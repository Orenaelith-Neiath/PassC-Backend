// src\plugins\jwt.ts

import fp from 'fastify-plugin';
import jwt from '@fastify/jwt';
import { JWT_ALGORITHM, loadJwtKeys } from './jwt-keys.js';

interface JwtOptions {
    privateKey: string; // PEM Ed25519 en base64
    expiresIn: string;
    issuer: string;
    audience: string;
}

export default fp<JwtOptions>(
    async (app, { privateKey, expiresIn, issuer, audience }) => {
        const { privatePem, publicPem, kid } = loadJwtKeys(privateKey);

        await app.register(jwt, {
            secret: { private: privatePem, public: publicPem },
            sign: {
                algorithm: JWT_ALGORITHM,
                expiresIn,
                iss: issuer,
                aud: audience,
                kid,
                header: { alg: JWT_ALGORITHM, typ: 'at+jwt' },
            },
            verify: {
                algorithms: [JWT_ALGORITHM],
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