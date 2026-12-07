import { generateKeyPairSync } from 'node:crypto';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import jwtPlugin from './jwt.js';
import { createAuthenticate } from './authenticate.js';

const newKey = () =>
    Buffer.from(generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' })).toString('base64');

const build = async (isSessionActive: (userId: string, sessionId: string) => Promise<boolean>) => {
    const app = Fastify();
    await app.register(jwtPlugin, {
        privateKey: newKey(),
        expiresIn: '15m',
        issuer: 'https://passc.test',
        audience: 'neiath',
    });
    app.get('/me', { preHandler: createAuthenticate(isSessionActive) }, async (req) => ({ sub: req.user.sub }));
    await app.ready();
    return app;
};

const get = (app: Awaited<ReturnType<typeof build>>, token?: string) =>
    app.inject({ method: 'GET', url: '/me', headers: token ? { authorization: `Bearer ${token}` } : {} });

describe('createAuthenticate', () => {
    it('deja pasar un token válido de una sesión activa', async () => {
        const isSessionActive = vi.fn().mockResolvedValue(true);
        const app = await build(isSessionActive);

        const res = await get(app, app.jwt.sign({ sub: 'u1', sid: 's1' }));

        expect(res.statusCode).toBe(200);
        expect(isSessionActive).toHaveBeenCalledWith('u1', 's1');
    });

    it('rechaza un token válido si la sesión fue revocada', async () => {
        const app = await build(vi.fn().mockResolvedValue(false));

        const res = await get(app, app.jwt.sign({ sub: 'u1', sid: 's1' }));

        expect(res.statusCode).toBe(401);
    });

    it('rechaza sin token y ni siquiera consulta la BD', async () => {
        const isSessionActive = vi.fn().mockResolvedValue(true);
        const app = await build(isSessionActive);

        const res = await get(app);

        expect(res.statusCode).toBe(401);
        expect(isSessionActive).not.toHaveBeenCalled();
    });
});