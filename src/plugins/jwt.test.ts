import { createHmac, createPrivateKey, createPublicKey, generateKeyPairSync } from 'node:crypto';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import jwtPlugin from './jwt.js';

const ISSUER = 'https://passc.test';
const AUDIENCE = 'neiath';

const newKey = () =>
    Buffer.from(generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' })).toString('base64');

const build = async (privateKey = newKey(), overrides: Partial<{ issuer: string; audience: string }> = {}) => {
    const app = Fastify();
    await app.register(jwtPlugin, { privateKey, expiresIn: '15m', issuer: ISSUER, audience: AUDIENCE, ...overrides });
    await app.ready();
    return app;
};

const b64u = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const header = (token: string) => JSON.parse(Buffer.from(token.split('.')[0]!, 'base64url').toString());

describe('plugin jwt (Ed25519)', () => {
    it('firma con EdDSA y lleva kid, typ, iss y aud', async () => {
        const app = await build();
        const token = app.jwt.sign({ sub: 'u1', sid: 's1' });

        expect(header(token)).toMatchObject({ alg: 'EdDSA', typ: 'at+jwt' });
        expect(header(token).kid).toBeTypeOf('string');
        expect(app.jwt.verify(token)).toMatchObject({ sub: 'u1', sid: 's1', iss: ISSUER, aud: AUDIENCE });
    });
    it('rechaza un token firmado con otra clave', async () => {
        const token = (await build()).jwt.sign({ sub: 'u1', sid: 's1' });
        const other = await build();

        expect(() => other.jwt.verify(token)).toThrow();
    });

    it('rechaza un iss distinto', async () => {
        const key = newKey();
        const token = (await build(key, { issuer: 'https://otro' })).jwt.sign({ sub: 'u1', sid: 's1' });
        const app = await build(key);

        expect(() => app.jwt.verify(token)).toThrow();
    });

    it('rechaza un aud distinto', async () => {
        const key = newKey();
        const token = (await build(key, { audience: 'otro' })).jwt.sign({ sub: 'u1', sid: 's1' });
        const app = await build(key);

        expect(() => app.jwt.verify(token)).toThrow();
    });

    it('rechaza HS256 forjado con la clave pública como secreto', async () => {
        const key = newKey();
        const app = await build(key);
        const publicPem = createPublicKey(createPrivateKey(Buffer.from(key, 'base64'))).export({
            type: 'spki',
            format: 'pem',
        }) as string;

        const head = b64u({ alg: 'HS256', typ: 'at+jwt' });
        const body = b64u({ sub: 'u1', sid: 's1', iss: ISSUER, aud: AUDIENCE, exp: Math.floor(Date.now() / 1000) + 600 });
        const sig = createHmac('sha256', publicPem).update(`${head}.${body}`).digest('base64url');

        expect(() => app.jwt.verify(`${head}.${body}.${sig}`)).toThrow();
    });

    it('rechaza alg none', async () => {
        const app = await build();
        const head = b64u({ alg: 'none', typ: 'at+jwt' });
        const body = b64u({ sub: 'u1', sid: 's1', iss: ISSUER, aud: AUDIENCE, exp: Math.floor(Date.now() / 1000) + 600 });
        expect(() => app.jwt.verify(`${head}.${body}.`)).toThrow();
    });
});