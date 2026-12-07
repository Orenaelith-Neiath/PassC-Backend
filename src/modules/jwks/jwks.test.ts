import { createPublicKey, generateKeyPairSync, verify, type JsonWebKey } from 'node:crypto';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import jwtPlugin from '../../plugins/jwt.js';
import { publicJwks } from '../../plugins/jwt-keys.js';
import { jwksModule } from './index.js';

const newKey = () =>
    Buffer.from(generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' })).toString('base64');

const buildJwksApp = async (key: string) => {
    const app = Fastify();
    await app.register(jwksModule({ jwks: publicJwks(key) }), { prefix: '/.well-known' });
    await app.ready();
    return app;
};

describe('GET /.well-known/jwks.json', () => {
    it('publica solo la clave pública, con cabeceras de caché', async () => {
        const app = await buildJwksApp(newKey());
        const res = await app.inject({ method: 'GET', url: '/.well-known/jwks.json' });

        expect(res.statusCode).toBe(200);
        expect(res.headers['content-type']).toContain('application/jwk-set+json');
        expect(res.headers['cache-control']).toBe('public, max-age=300');

        const { keys } = res.json<{ keys: Record<string, unknown>[] }>();
        expect(keys).toHaveLength(1);
        expect(keys[0]).toMatchObject({ kty: 'OKP', crv: 'Ed25519', use: 'sig', alg: 'EdDSA' });
        expect(keys[0]).not.toHaveProperty('d'); // 'd' sería la clave privada
    });

    it('un token de PassC se verifica solo con la clave pública del JWKS', async () => {
        const key = newKey();

        const passc = Fastify();
        await passc.register(jwtPlugin, {
            privateKey: key,
            expiresIn: '15m',
            issuer: 'https://passc.test',
            audience: 'neiath',
        });
        await passc.ready();
        const token = passc.jwt.sign({ sub: 'u1', sid: 's1' });

        // "otro backend": solo conoce lo que publica el JWKS
        const res = await (await buildJwksApp(key)).inject({ method: 'GET', url: '/.well-known/jwks.json' });
        const { keys } = res.json<{ keys: (JsonWebKey & { kid: string })[] }>();

        const [head, body, sig] = token.split('.') as [string, string, string];
        const { kid } = JSON.parse(Buffer.from(head, 'base64url').toString());
        const jwk = keys.find((k) => k.kid === kid);
        expect(jwk).toBeDefined();

        const publicKey = createPublicKey({ key: jwk as JsonWebKey, format: 'jwk' });
        const signature = Buffer.from(sig, 'base64url');

        expect(verify(null, Buffer.from(`${head}.${body}`), publicKey, signature)).toBe(true);

        const forgedBody = Buffer.from(JSON.stringify({ sub: 'admin' })).toString('base64url');
        expect(verify(null, Buffer.from(`${head}.${forgedBody}`), publicKey, signature)).toBe(false);
    });
});