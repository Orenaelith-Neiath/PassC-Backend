// src\plugins\jwt.ts

import { createHash, createPrivateKey, createPublicKey, type KeyObject } from 'node:crypto';
import fp from 'fastify-plugin';
import jwt from '@fastify/jwt';

interface JwtOptions {
    privateKey: string; // PEM Ed25519 en base64
    expiresIn: string;
    issuer: string;
    audience: string;
}

// Ed25519 se llama "EdDSA" en fast-jwt (la base de @fastify/jwt).
const ALGORITHM = 'EdDSA';

// kid = huella SHA-256 de la clave pública (RFC 7638): estable y sin variable extra que sincronizar.
const keyId = (publicKey: KeyObject) => {
    const { crv, kty, x } = publicKey.export({ format: 'jwk' });
    return createHash('sha256').update(JSON.stringify({ crv, kty, x })).digest('base64url');
};

export default fp<JwtOptions>(
    async (app, { privateKey, expiresIn, issuer, audience }) => {
        const priv = createPrivateKey(Buffer.from(privateKey, 'base64'));
        const pub = createPublicKey(priv);

        await app.register(jwt, {
            secret: {
                private: priv.export({ type: 'pkcs8', format: 'pem' }),
                public: pub.export({ type: 'spki', format: 'pem' }),
            },
            sign: {
                algorithm: ALGORITHM,
                expiresIn,
                iss: issuer,
                aud: audience,
                kid: keyId(pub),
                header: { alg: ALGORITHM, typ: 'at+jwt' },
            },
            verify: {
                algorithms: [ALGORITHM],
                allowedIss: issuer,
                allowedAud: audience,
                requiredClaims: ['exp', 'sub', 'sid'],
            },
        });
    },
    { name: 'jwt' },
);

declare module '@fastify/jwt' {
    interface FastifyJWT {
        payload: { sub: string; sid: string };
        user: { sub: string; sid: string };
    }
}