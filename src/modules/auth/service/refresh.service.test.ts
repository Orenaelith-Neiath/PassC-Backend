// src\modules\auth\service\refresh.service.test.ts

import { describe, expect, it, vi } from 'vitest';
import type { RevokeReason, RotateSession } from '../contract/refresh.contract.js';
import {
    CLIENT,
    DAY_MS,
    NOW,
    advanceSeconds,
    expectSuccess,
    fakeAccessToken,
    useFrozenTime,
} from '../test-support/helpers.js';
import { createInMemoryStore, sha256 } from '../test-support/in-memory-store.js';
import { refreshSession } from './refresh.service.js';

const REFRESH_DAYS = 7;
const GRACE_SECONDS = 10;

type Deps = Parameters<typeof refreshSession>[0];

const setup = (overrides: Partial<Deps> = {}) => {
    const store = createInMemoryStore();
    const signAccessToken = vi.fn(fakeAccessToken);
    const refresh = refreshSession({
        findSession: store.findSession,
        rotateSession: store.rotateSession,
        revokeFamily: store.revokeFamily,
        signAccessToken,
        refreshTokenDays: REFRESH_DAYS,
        reuseGraceSeconds: GRACE_SECONDS,
        ...overrides,
    });
    return { store, signAccessToken, refresh };
};

describe('refreshSession', () => {
    useFrozenTime();

    describe('rotación', () => {
        it('revoca la sesión vieja (ROTATED) y abre una nueva en la misma familia con otros tokens', async () => {
            const { store, refresh, signAccessToken } = setup();
            const user = store.addUser();
            const oldId = store.seedSession(user.id, 'token-viejo');

            const result = expectSuccess(await refresh('token-viejo', CLIENT));

            const [created] = store.activeSessionsOf(user.id);
            expect(store.get(oldId)).toMatchObject({ revokedAt: NOW, revokedReason: 'ROTATED' });
            expect(store.activeSessionsOf(user.id)).toHaveLength(1);
            expect(created?.id).not.toBe(oldId);
            expect(created?.familyId).toBe(store.get(oldId)?.familyId);
            expect(result.refreshToken).not.toBe('token-viejo');
            expect(result.accessToken).toBe(`at:${user.id}:${created?.id}`);
            expect(signAccessToken).toHaveBeenCalledOnce();
            expect(result.user).toEqual({ uid: user.uid, username: user.username });
        });

        it('guarda solo el sha256 del refresh token nuevo, nunca el token', async () => {
            const { store, refresh } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-viejo');

            const result = expectSuccess(await refresh('token-viejo', CLIENT));

            const [created] = store.activeSessionsOf(user.id);
            expect(created?.refreshTokenHash).toBe(sha256(result.refreshToken));
            expect(created?.refreshTokenHash).not.toBe(result.refreshToken);
        });

        it('la sesión nueva dura refreshTokenDays y recuerda ip y userAgent del cliente actual', async () => {
            const { store, refresh } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-viejo', { ip: '1.1.1.1', userAgent: 'otro' });

            const result = expectSuccess(await refresh('token-viejo', CLIENT));

            const [created] = store.activeSessionsOf(user.id);
            expect(result.refreshExpiresAt).toEqual(new Date(NOW.getTime() + REFRESH_DAYS * DAY_MS));
            expect(created).toMatchObject({
                ip: CLIENT.ip,
                userAgent: CLIENT.userAgent,
                expiresAt: result.refreshExpiresAt,
            });
        });

        it('el token nuevo sirve para el siguiente refresh y siempre queda una sola sesión activa', async () => {
            const { store, refresh } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-0');

            const first = expectSuccess(await refresh('token-0', CLIENT));
            const second = expectSuccess(await refresh(first.refreshToken, CLIENT));

            expect(second.refreshToken).not.toBe(first.refreshToken);
            expect(store.activeSessionsOf(user.id)).toHaveLength(1);
        });
    });

    describe('rechazos (devuelven null y no crean ni firman nada)', () => {
        it('token desconocido: no revoca nada', async () => {
            const { store, refresh, signAccessToken } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-real');

            expect(await refresh('token-inventado', CLIENT)).toBeNull();

            expect(store.activeSessionsOf(user.id)).toHaveLength(1);
            expect(signAccessToken).not.toHaveBeenCalled();
        });

        it('sesión vencida', async () => {
            const { store, refresh, signAccessToken } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-vencido', { expiresAt: new Date(NOW.getTime() - 1000) });

            expect(await refresh('token-vencido', CLIENT)).toBeNull();

            expect(store.all()).toHaveLength(1);
            expect(signAccessToken).not.toHaveBeenCalled();
        });

        it.each(['PENDING', 'SUSPENDED', 'DISABLED'] as const)('usuario en estado %s', async (status) => {
            const { store, refresh, signAccessToken } = setup();
            const user = store.addUser({ status });
            store.seedSession(user.id, 'token');

            expect(await refresh('token', CLIENT)).toBeNull();

            expect(store.all()).toHaveLength(1);
            expect(signAccessToken).not.toHaveBeenCalled();
        });

        it('usuario borrado (deletedAt)', async () => {
            const { store, refresh, signAccessToken } = setup();
            const user = store.addUser({ deletedAt: new Date(NOW.getTime() - DAY_MS) });
            store.seedSession(user.id, 'token');

            expect(await refresh('token', CLIENT)).toBeNull();

            expect(store.all()).toHaveLength(1);
            expect(signAccessToken).not.toHaveBeenCalled();
        });

        it.each<RevokeReason | null>([
            'LOGOUT',
            'PASSWORD_CHANGED',
            'USER_REVOKED',
            'ACCOUNT_STATUS',
            'REUSE_DETECTED',
            null, // sesión cerrada antes de que existiera el motivo
        ])('sesión cerrada a propósito (motivo %s): null, sin castigar a los demás dispositivos', async (reason) => {
            const { store, refresh, signAccessToken } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-cerrado', {
                revokedAt: new Date(NOW.getTime() - 60_000),
                revokedReason: reason,
            });
            const otroId = store.seedSession(user.id, 'token-otro');

            expect(await refresh('token-cerrado', CLIENT)).toBeNull();

            expect(store.get(otroId)?.revokedAt).toBeNull();
            expect(store.all()).toHaveLength(2);
            expect(signAccessToken).not.toHaveBeenCalled();
        });
    });

    describe('reutilización de un token ya rotado (fuera de la ventana de gracia)', () => {
        it('cierra solo la cadena de ese dispositivo y deja vivos los demás', async () => {
            const { store, refresh } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-pc');
            const movilId = store.seedSession(user.id, 'token-movil'); // otro dispositivo, otra familia
            const renewed = expectSuccess(await refresh('token-pc', CLIENT)); // rotación legítima
            advanceSeconds(GRACE_SECONDS + 1);

            expect(await refresh('token-pc', CLIENT)).toBeNull(); // el token viejo reaparece: posible robo

            expect(await refresh(renewed.refreshToken, CLIENT)).toBeNull(); // la cadena entera quedó cerrada
            expect(store.activeSessionsOf(user.id).map((s) => s.id)).toEqual([movilId]);
            expect(store.all().filter((s) => s.revokedReason === 'REUSE_DETECTED')).toHaveLength(1);
        });

        it('no afecta a las sesiones de otros usuarios', async () => {
            const { store, refresh } = setup();
            const alice = store.addUser();
            const bob = store.addUser();
            store.seedSession(alice.id, 'token-alice');
            store.seedSession(bob.id, 'token-bob');
            expectSuccess(await refresh('token-alice', CLIENT));
            advanceSeconds(GRACE_SECONDS + 1);

            await refresh('token-alice', CLIENT); // reutilización en la cuenta de alice

            expect(store.activeSessionsOf(alice.id)).toHaveLength(0);
            expect(store.activeSessionsOf(bob.id)).toHaveLength(1);
        });

        it('tras un logout, usar ese token solo da null: ya no cierra otros dispositivos', async () => {
            const { store, refresh } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-pc');
            const movilId = store.seedSession(user.id, 'token-movil');
            await store.revokeSession(sha256('token-pc')); // logout legítimo en el PC
            advanceSeconds(GRACE_SECONDS + 1);

            expect(await refresh('token-pc', CLIENT)).toBeNull();

            expect(store.get(movilId)?.revokedAt).toBeNull();
        });
    });

    describe('ventana de gracia (reintentos y pestañas simultáneas)', () => {
        it('un token recién rotado se acepta una vez más y abre una sesión hermana', async () => {
            const { store, refresh } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-0');
            const first = expectSuccess(await refresh('token-0', CLIENT));
            advanceSeconds(GRACE_SECONDS - 1);

            const retry = expectSuccess(await refresh('token-0', CLIENT));

            const active = store.activeSessionsOf(user.id);
            expect(retry.refreshToken).not.toBe(first.refreshToken);
            expect(active).toHaveLength(2);
            expect(new Set(active.map((s) => s.familyId)).size).toBe(1); // hermanas: misma familia
        });

        it('pasada la ventana, usar el token viejo cierra también a la hermana', async () => {
            const { store, refresh } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-0');
            expectSuccess(await refresh('token-0', CLIENT));
            advanceSeconds(GRACE_SECONDS - 1);
            expectSuccess(await refresh('token-0', CLIENT)); // hermana
            advanceSeconds(2);

            expect(await refresh('token-0', CLIENT)).toBeNull();

            expect(store.activeSessionsOf(user.id)).toHaveLength(0);
        });

        it('con ventana 0 cualquier reutilización posterior es robo', async () => {
            const { store, refresh } = setup({ reuseGraceSeconds: 0 });
            const user = store.addUser();
            store.seedSession(user.id, 'token-0');
            expectSuccess(await refresh('token-0', CLIENT));
            advanceSeconds(1);

            expect(await refresh('token-0', CLIENT)).toBeNull();

            expect(store.activeSessionsOf(user.id)).toHaveLength(0);
        });
    });

    describe('concurrencia', () => {
        it('si rotateSession devuelve null responde null y no firma ningún token', async () => {
            const rotateSession = vi.fn<RotateSession>().mockResolvedValue(null);
            const { store, refresh, signAccessToken } = setup({ rotateSession });
            const user = store.addUser();
            store.seedSession(user.id, 'token');

            expect(await refresh('token', CLIENT)).toBeNull();

            expect(signAccessToken).not.toHaveBeenCalled();
        });

        it('dos refresh simultáneos con el mismo token: los dos tienen éxito (la segunda es hermana)', async () => {
            const { store, refresh, signAccessToken } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token');

            // Promise.all con un arreglo literal devuelve una tupla tipada: no hay "possibly undefined"
            const [first, second] = await Promise.all([refresh('token', CLIENT), refresh('token', CLIENT)]);

            const a = expectSuccess(first);
            const b = expectSuccess(second);
            expect(a.refreshToken).not.toBe(b.refreshToken);
            expect(store.activeSessionsOf(user.id)).toHaveLength(2);
            expect(signAccessToken).toHaveBeenCalledTimes(2);
        });
    });
});