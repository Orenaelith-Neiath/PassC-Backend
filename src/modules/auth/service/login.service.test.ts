// src\modules\auth\service\login.service.test.ts

import { describe, expect, it, vi } from 'vitest';
import { fakeHash, fakeHasher } from '../test-support/fake-hasher.js';
import { CLIENT, DAY_MS, NOW, expectSuccess, fakeAccessToken, useFrozenTime } from '../test-support/helpers.js';
import { createInMemoryStore, sha256 } from '../test-support/in-memory-store.js';
import type { FakeUser } from '../test-support/in-memory-store.js';
import { loginUser } from './login.service.js';

const REFRESH_DAYS = 7;
const EMAIL = 'ana@neiath.test';
const PASSWORD = 'clave-correcta';
const INPUT = { email: EMAIL, password: PASSWORD };

const setup = (userOverrides: Partial<FakeUser> = {}) => {
    const store = createInMemoryStore();
    const hasher = { hash: vi.fn(fakeHasher.hash), verify: vi.fn(fakeHasher.verify) };
    const signAccessToken = vi.fn(fakeAccessToken);
    const login = loginUser({
        findCredentials: store.findCredentials,
        hasher,
        createSession: store.createSession,
        signAccessToken,
        refreshTokenDays: REFRESH_DAYS,
    });
    const user = store.addUser({ email: EMAIL, passwordHash: fakeHash(PASSWORD), ...userOverrides });
    return { store, hasher, signAccessToken, login, user };
};

describe('loginUser', () => {
    useFrozenTime();

    describe('credenciales correctas', () => {
        it('abre una sesión y devuelve access token, refresh token y datos públicos', async () => {
            const { store, hasher, login, user } = setup();

            const result = expectSuccess(await login(INPUT, CLIENT));

            const [session] = store.activeSessionsOf(user.id);
            expect(store.all()).toHaveLength(1);
            expect(hasher.verify).toHaveBeenCalledWith(user.passwordHash, PASSWORD); // orden (hash, plain)
            expect(result.accessToken).toBe(`at:${user.id}:${session?.id}`);
            expect(result.user).toEqual({ uid: user.uid, username: user.username });
            expect(result.refreshExpiresAt).toEqual(new Date(NOW.getTime() + REFRESH_DAYS * DAY_MS));
            expect(session).toMatchObject({
                userId: user.id,
                ip: CLIENT.ip,
                userAgent: CLIENT.userAgent,
                expiresAt: result.refreshExpiresAt,
            });
        });

        it('el refresh token es aleatorio de 256 bits y solo se guarda su sha256', async () => {
            const { store, login, user } = setup();

            const result = expectSuccess(await login(INPUT, CLIENT));

            const [session] = store.activeSessionsOf(user.id);
            expect(result.refreshToken).toMatch(/^[A-Za-z0-9_-]{43}$/); // 32 bytes en base64url
            expect(session?.refreshTokenHash).toBe(sha256(result.refreshToken));
            expect(session?.refreshTokenHash).not.toBe(result.refreshToken);
        });

        it('cada login abre una sesión propia con un refresh token distinto', async () => {
            const { store, login, user } = setup();

            const first = expectSuccess(await login(INPUT, CLIENT));
            const second = expectSuccess(await login(INPUT, CLIENT));

            expect(second.refreshToken).not.toBe(first.refreshToken);
            expect(store.activeSessionsOf(user.id)).toHaveLength(2);
        });

        it('la respuesta no expone hash de contraseña, id interno ni correo', async () => {
            const { login } = setup();

            const result = expectSuccess(await login(INPUT, CLIENT));

            expect(Object.keys(result).sort()).toEqual(['accessToken', 'refreshExpiresAt', 'refreshToken', 'user']);
            expect(Object.keys(result.user).sort()).toEqual(['uid', 'username']);
        });
    });

    describe('rechazos (null, sin sesión ni access token)', () => {
        it('email inexistente: igual verifica contra el hash de relleno', async () => {
            const { store, hasher, signAccessToken, login } = setup();
            const dummy = await hasher.hash.mock.results[0]?.value; // el que crea loginUser al construirse

            expect(await login({ email: 'nadie@neiath.test', password: 'cualquiera' }, CLIENT)).toBeNull();

            expect(hasher.verify).toHaveBeenCalledOnce();
            expect(hasher.verify).toHaveBeenCalledWith(dummy, 'cualquiera');
            expect(store.all()).toHaveLength(0);
            expect(signAccessToken).not.toHaveBeenCalled();
        });

        it('contraseña incorrecta', async () => {
            const { store, signAccessToken, login } = setup();

            expect(await login({ email: EMAIL, password: 'otra-clave' }, CLIENT)).toBeNull();

            expect(store.all()).toHaveLength(0);
            expect(signAccessToken).not.toHaveBeenCalled();
        });

        it.each(['PENDING', 'SUSPENDED', 'DISABLED'] as const)(
            'cuenta %s, aunque la contraseña sea correcta',
            async (status) => {
                const { store, signAccessToken, login } = setup({ status });

                expect(await login(INPUT, CLIENT)).toBeNull();

                expect(store.all()).toHaveLength(0);
                expect(signAccessToken).not.toHaveBeenCalled();
            },
        );

        it('cuenta borrada (deletedAt), aunque la contraseña sea correcta', async () => {
            const { store, signAccessToken, login } = setup({ deletedAt: new Date(NOW.getTime() - DAY_MS) });

            expect(await login(INPUT, CLIENT)).toBeNull();

            expect(store.all()).toHaveLength(0);
            expect(signAccessToken).not.toHaveBeenCalled();
        });
    });
});