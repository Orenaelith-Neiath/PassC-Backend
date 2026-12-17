// src\auth.flow.test.ts

import { generateKeyPairSync } from 'node:crypto';
import Fastify from 'fastify';
import type { FastifyInstance } from 'fastify';
import { describe, expect, it } from 'vitest';
import { authModule } from './modules/auth/index.js';
import { fakeHasher } from './modules/auth/test-support/fake-hasher.js';
import { advanceSeconds, useFrozenTime } from './modules/auth/test-support/helpers.js';
import { createInMemoryStore } from './modules/auth/test-support/in-memory-store.js';
import { createAuthenticate } from './plugins/authenticate.js';
import cookiePlugin from './plugins/cookie.js';
import jwtPlugin from './plugins/jwt.js';

const ISSUER = 'https://passc.test';
const AUDIENCE = 'neiath';
const EMAIL = 'ana@neiath.test';
const PASSWORD = 'clave-larga-de-prueba';
const BODY_MODE = { 'x-token-delivery': 'body' };
const GRACE_SECONDS = 10;

interface LoginBody {
    accessToken: string;
    user: { uid: string; username: string };
    refreshToken?: string;
    refreshExpiresAt?: string;
}

const newKey = () =>
    Buffer.from(generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' })).toString('base64');

/** Misma composición que app.ts, pero con el almacén en memoria en lugar de Prisma. Deja un usuario ya registrado. */
const build = async () => {
    const store = createInMemoryStore();
    const app = Fastify();
    await app.register(cookiePlugin, { secret: 's'.repeat(32) });
    await app.register(jwtPlugin, { privateKey: newKey(), expiresIn: '15m', issuer: ISSUER, audience: AUDIENCE });
    await app.register(
        authModule({
            repositories: store.repositories,
            hasher: fakeHasher,
            signAccessToken: (userId, sessionId) => app.jwt.sign({ sub: userId, sid: sessionId }),
            refreshTokenDays: 7,
            reuseGraceSeconds: GRACE_SECONDS,
            cookieSecure: false,
            authenticate: createAuthenticate(store.isSessionActive),
        }),
        { prefix: '/auth' },
    );
    await app.ready();
    await app.inject({ method: 'POST', url: '/auth/register', payload: { email: EMAIL, password: PASSWORD } });
    return { app, store };
};

// --- Helpers de cookies y JWT ---

type WithHeaders = { headers: Record<string, unknown> };

const setCookies = (res: WithHeaders) =>
    [res.headers['set-cookie']].flat().filter((c): c is string => typeof c === 'string');

const refreshSetCookie = (res: WithHeaders) => setCookies(res).find((c) => c.startsWith('refresh_token='));

const refreshValue = (res: WithHeaders) => refreshSetCookie(res)?.split(';')[0]?.split('=')[1] ?? '';

/** Lo que cualquier cliente puede leer de un JWT sin la clave: cabecera y payload van en base64url. */
const decodeJwt = (token: string) => {
    const [header, payload] = token.split('.');
    const parse = (part?: string) =>
        JSON.parse(Buffer.from(part ?? '', 'base64url').toString('utf8')) as Record<string, unknown>;
    return { header: parse(header), payload: parse(payload) };
};

// --- Helpers de peticiones ---

const login = (app: FastifyInstance, headers: Record<string, string> = {}) =>
    app.inject({ method: 'POST', url: '/auth/login', headers, payload: { email: EMAIL, password: PASSWORD } });

const me = (app: FastifyInstance, accessToken: string) =>
    app.inject({ method: 'GET', url: '/auth/me', headers: { authorization: `Bearer ${accessToken}` } });

const refreshByCookie = (app: FastifyInstance, value: string) =>
    app.inject({ method: 'POST', url: '/auth/refresh', headers: { cookie: `refresh_token=${value}` } });

const logoutByCookie = (app: FastifyInstance, value: string) =>
    app.inject({ method: 'POST', url: '/auth/logout', headers: { cookie: `refresh_token=${value}` } });

const loginByCookie = async (app: FastifyInstance) => {
    const res = await login(app);
    return { res, accessToken: res.json<LoginBody>().accessToken, refresh: refreshValue(res) };
};

describe('auth: flujo HTTP', () => {
    useFrozenTime();

    describe('modo cookie (navegador)', () => {
        it('login: refresh token solo en cookie httpOnly y access token en el cuerpo', async () => {
            const { app } = await build();

            const res = await login(app);

            expect(res.statusCode).toBe(200);
            expect(Object.keys(res.json<LoginBody>()).sort()).toEqual(['accessToken', 'user']);
            const cookie = refreshSetCookie(res) ?? '';
            expect(cookie).toContain('HttpOnly');
            expect(cookie).toContain('SameSite=Strict');
            expect(cookie).toContain('Path=/auth');
            expect(res.headers['cache-control']).toBe('no-store');
        });

        it('el access token es EdDSA, typ at+jwt, con kid, sub, sid, iss, aud y exp', async () => {
            const { app, store } = await build();

            const { accessToken } = await loginByCookie(app);

            const { header, payload } = decodeJwt(accessToken);
            const [session] = store.all();
            expect(header).toMatchObject({ alg: 'EdDSA', typ: 'at+jwt' });
            expect(header.kid).toEqual(expect.any(String));
            expect(payload).toMatchObject({ iss: ISSUER, aud: AUDIENCE, sub: session?.userId, sid: session?.id });
            expect(payload.exp).toEqual(expect.any(Number));
        });

        it('/auth/me responde con el access token y rechaza sin él', async () => {
            const { app } = await build();
            const { accessToken } = await loginByCookie(app);

            const ok = await me(app, accessToken);
            const sinToken = await app.inject({ method: 'GET', url: '/auth/me' });

            expect(ok.statusCode).toBe(200);
            expect(ok.json()).toEqual({ uid: expect.any(String), username: expect.any(String), email: EMAIL });
            expect(sinToken.statusCode).toBe(401);
        });

        it('refresh entrega cookie y access token nuevos e invalida el access token anterior', async () => {
            const { app } = await build();
            const first = await loginByCookie(app);

            const res = await refreshByCookie(app, first.refresh);

            expect(res.statusCode).toBe(200);
            const second = { accessToken: res.json<LoginBody>().accessToken, refresh: refreshValue(res) };
            expect(second.refresh).not.toBe('');
            expect(second.refresh).not.toBe(first.refresh);
            expect(second.accessToken).not.toBe(first.accessToken);
            expect((await me(app, first.accessToken)).statusCode).toBe(401); // su sid quedó revocado
            expect((await me(app, second.accessToken)).statusCode).toBe(200);
        });

        it('logout: 204, limpia la cookie y el access token deja de valer', async () => {
            const { app } = await build();
            const { accessToken, refresh } = await loginByCookie(app);

            const res = await logoutByCookie(app, refresh);

            expect(res.statusCode).toBe(204);
            expect(refreshSetCookie(res)).toMatch(/^refresh_token=;/);
            expect((await me(app, accessToken)).statusCode).toBe(401);
        });

        it('refresh sin cookie o con una inventada: 401 y limpia la cookie', async () => {
            const { app } = await build();

            const sinCookie = await app.inject({ method: 'POST', url: '/auth/refresh' });
            const inventada = await refreshByCookie(app, 'x'.repeat(43));

            for (const res of [sinCookie, inventada]) {
                expect(res.statusCode).toBe(401);
                expect(refreshSetCookie(res)).toMatch(/^refresh_token=;/);
            }
        });

        it('reutilizar el token viejo pasada la ventana de gracia: 401 y cierra solo la cadena de ese dispositivo', async () => {
            const { app } = await build();
            const pc = await loginByCookie(app);
            const movil = await loginByCookie(app); // otro dispositivo
            const rotated = await refreshByCookie(app, pc.refresh);
            const pcNuevo = { accessToken: rotated.json<LoginBody>().accessToken, refresh: refreshValue(rotated) };
            advanceSeconds(GRACE_SECONDS + 1);

            const reuse = await refreshByCookie(app, pc.refresh);

            expect(reuse.statusCode).toBe(401);
            expect((await me(app, pcNuevo.accessToken)).statusCode).toBe(401);
            expect((await refreshByCookie(app, pcNuevo.refresh)).statusCode).toBe(401);
            expect((await me(app, movil.accessToken)).statusCode).toBe(200); // el otro dispositivo sigue vivo
        });

        it('dos refresh seguidos con el mismo token (reintento o dos pestañas): los dos funcionan', async () => {
            const { app } = await build();
            const first = await loginByCookie(app);

            const a = await refreshByCookie(app, first.refresh);
            const b = await refreshByCookie(app, first.refresh);

            expect(a.statusCode).toBe(200);
            expect(b.statusCode).toBe(200);
            expect(refreshValue(a)).not.toBe(refreshValue(b));
            expect((await me(app, a.json<LoginBody>().accessToken)).statusCode).toBe(200);
            expect((await me(app, b.json<LoginBody>().accessToken)).statusCode).toBe(200);
        });

        it('tras un logout, reintentar con ese refresh token da 401 y no cierra otro dispositivo', async () => {
            const { app } = await build();
            const pc = await loginByCookie(app);
            const movil = await loginByCookie(app);
            await logoutByCookie(app, pc.refresh);
            advanceSeconds(GRACE_SECONDS + 1);

            const res = await refreshByCookie(app, pc.refresh);

            expect(res.statusCode).toBe(401);
            expect((await me(app, movil.accessToken)).statusCode).toBe(200);
        });
    });

    describe('modo body (apps nativas y juegos)', () => {
        it('login con x-token-delivery: body devuelve el refresh token en el cuerpo y no pone cookie', async () => {
            const { app } = await build();

            const res = await login(app, BODY_MODE);

            const body = res.json<LoginBody>();
            expect(res.statusCode).toBe(200);
            expect(Object.keys(body).sort()).toEqual(['accessToken', 'refreshExpiresAt', 'refreshToken', 'user']);
            expect(body.refreshToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
            expect(setCookies(res)).toHaveLength(0);
        });

        it('refresh por body rota el token y el access token anterior deja de valer', async () => {
            const { app } = await build();
            const first = (await login(app, BODY_MODE)).json<LoginBody & { refreshToken: string }>();

            const res = await app.inject({
                method: 'POST',
                url: '/auth/refresh',
                headers: BODY_MODE,
                payload: { refreshToken: first.refreshToken },
            });

            const second = res.json<LoginBody & { refreshToken: string }>();
            expect(res.statusCode).toBe(200);
            expect(second.refreshToken).not.toBe(first.refreshToken);
            expect((await me(app, first.accessToken)).statusCode).toBe(401);
            expect((await me(app, second.accessToken)).statusCode).toBe(200);
        });

        it('refresh por body con un token demasiado corto: 401', async () => {
            const { app } = await build();

            const res = await app.inject({
                method: 'POST',
                url: '/auth/refresh',
                headers: BODY_MODE,
                payload: { refreshToken: 'corto' },
            });

            expect(res.statusCode).toBe(401);
        });
    });

    describe('credenciales, registro y contraseña', () => {
        it('email inexistente y contraseña errónea responden igual: 401 sin pistas', async () => {
            const { app } = await build();

            const wrong = await app.inject({
                method: 'POST',
                url: '/auth/login',
                payload: { email: EMAIL, password: 'otra-clave-distinta' },
            });
            const unknown = await app.inject({
                method: 'POST',
                url: '/auth/login',
                payload: { email: 'nadie@neiath.test', password: PASSWORD },
            });

            expect(wrong.statusCode).toBe(401);
            expect(unknown.statusCode).toBe(401);
            expect(unknown.json()).toEqual(wrong.json());
        });

        it('login con datos inválidos: 400', async () => {
            const { app } = await build();

            const res = await app.inject({ method: 'POST', url: '/auth/login', payload: { email: EMAIL } });

            expect(res.statusCode).toBe(400);
        });

        // COMPORTAMIENTO ACTUAL, DECISIÓN PENDIENTE (punto 3 de los pendientes): el 409 revela qué correos existen.
        it('registrar un email que ya existe responde 409', async () => {
            const { app } = await build();

            const res = await app.inject({
                method: 'POST',
                url: '/auth/register',
                payload: { email: EMAIL, password: PASSWORD },
            });

            expect(res.statusCode).toBe(409);
        });

        it('cambiar la contraseña cierra las demás sesiones y conserva la actual', async () => {
            const { app } = await build();
            const actual = await loginByCookie(app);
            const otra = await loginByCookie(app);

            const res = await app.inject({
                method: 'PUT',
                url: '/auth/password',
                headers: { authorization: `Bearer ${actual.accessToken}` },
                payload: { currentPassword: PASSWORD, newPassword: 'nueva-clave-larga-123' },
            });

            expect(res.statusCode).toBe(204);
            expect((await me(app, actual.accessToken)).statusCode).toBe(200);
            expect((await me(app, otra.accessToken)).statusCode).toBe(401);
        });

        it('cambiar la contraseña con la actual incorrecta: 403 y no cierra nada', async () => {
            const { app } = await build();
            const { accessToken } = await loginByCookie(app);

            const res = await app.inject({
                method: 'PUT',
                url: '/auth/password',
                headers: { authorization: `Bearer ${accessToken}` },
                payload: { currentPassword: 'no-es-la-actual', newPassword: 'nueva-clave-larga-123' },
            });

            expect(res.statusCode).toBe(403);
            expect((await me(app, accessToken)).statusCode).toBe(200);
        });
    });
});