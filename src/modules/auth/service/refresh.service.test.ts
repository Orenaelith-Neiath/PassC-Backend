// src\modules\auth\service\refresh.service.test.ts

import { describe, expect, it, vi } from 'vitest';
import type { RotateSession } from '../contract/refresh.contract.js';
import { CLIENT, DAY_MS, NOW, expectSuccess, fakeAccessToken, useFrozenTime } from '../test-support/helpers.js';
import { createInMemoryStore, sha256 } from '../test-support/in-memory-store.js';
import { refreshSession } from './refresh.service.js';

const REFRESH_DAYS = 7;

type Deps = Parameters<typeof refreshSession>[0];

const setup = (overrides: Partial<Deps> = {}) => {
    const store = createInMemoryStore();
    const signAccessToken = vi.fn(fakeAccessToken);
    const refresh = refreshSession({
        findSession: store.findSession,
        rotateSession: store.rotateSession,
        revokeUserSessions: store.revokeUserSessions,
        signAccessToken,
        refreshTokenDays: REFRESH_DAYS,
        ...overrides,
    });
    return { store, signAccessToken, refresh };
};

describe('refreshSession', () => {
    useFrozenTime();

    describe('rotación', () => {
        it('revoca la sesión vieja y abre una nueva con otros tokens', async () => {
            const { store, refresh, signAccessToken } = setup();
            const user = store.addUser();
            const oldId = store.seedSession(user.id, 'token-viejo');

            const result = expectSuccess(await refresh('token-viejo', CLIENT));

            const [created] = store.activeSessionsOf(user.id);
            expect(store.get(oldId)?.revokedAt).toEqual(NOW);
            expect(store.activeSessionsOf(user.id)).toHaveLength(1);
            expect(created?.id).not.toBe(oldId);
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
    });

    describe('reutilización de un token ya rotado', () => {
        it('cierra TODAS las sesiones del usuario, incluida la recién emitida', async () => {
            const { store, refresh } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-pc');
            const movilId = store.seedSession(user.id, 'token-movil'); // otro dispositivo
            const renewed = expectSuccess(await refresh('token-pc', CLIENT)); // rotación legítima

            expect(await refresh('token-pc', CLIENT)).toBeNull(); // el token viejo reaparece: posible robo

            expect(store.activeSessionsOf(user.id)).toHaveLength(0);
            expect(store.get(movilId)?.revokedAt).toBeInstanceOf(Date);
            expect(await refresh(renewed.refreshToken, CLIENT)).toBeNull(); // la nueva ya no sirve
        });

        it('no afecta a las sesiones de otros usuarios', async () => {
            const { store, refresh } = setup();
            const alice = store.addUser();
            const bob = store.addUser();
            store.seedSession(alice.id, 'token-alice');
            store.seedSession(bob.id, 'token-bob');
            expectSuccess(await refresh('token-alice', CLIENT));

            await refresh('token-alice', CLIENT); // reutilización en la cuenta de alice

            expect(store.activeSessionsOf(alice.id)).toHaveLength(0);
            expect(store.activeSessionsOf(bob.id)).toHaveLength(1);
        });

        // COMPORTAMIENTO ACTUAL, DECISIÓN PENDIENTE: logout y cambio de contraseña también ponen revokedAt,
        // y el servicio no distingue "rotada" de "cerrada a propósito". Si se cambia, este test se actualiza.
        it('tras un logout, usar ese refresh token también cierra todas las sesiones', async () => {
            const { store, refresh } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token-pc');
            const movilId = store.seedSession(user.id, 'token-movil');
            await store.revokeSession(sha256('token-pc')); // logout legítimo en el PC

            expect(await refresh('token-pc', CLIENT)).toBeNull();

            expect(store.get(movilId)?.revokedAt).toBeInstanceOf(Date);
        });
    });

    describe('concurrencia', () => {
        it('si rotateSession pierde la carrera devuelve null y no firma ningún token', async () => {
            const rotateSession = vi.fn<RotateSession>().mockResolvedValue(null);
            const { store, refresh, signAccessToken } = setup({ rotateSession });
            const user = store.addUser();
            store.seedSession(user.id, 'token');

            expect(await refresh('token', CLIENT)).toBeNull();

            expect(signAccessToken).not.toHaveBeenCalled();
        });

        it('dos refresh simultáneos con el mismo token: gana uno y el perdedor no cierra la sesión del ganador', async () => {
            const { store, refresh, signAccessToken } = setup();
            const user = store.addUser();
            store.seedSession(user.id, 'token');

            const results = await Promise.all([refresh('token', CLIENT), refresh('token', CLIENT)]);

            expect(results.filter((r) => r !== null)).toHaveLength(1);
            expect(store.activeSessionsOf(user.id)).toHaveLength(1);
            expect(signAccessToken).toHaveBeenCalledOnce();
        });
    });
});