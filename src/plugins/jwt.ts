// src\plugins\jwt.ts

import fp from 'fastify-plugin';
import jwt from '@fastify/jwt';

export default fp<{ secret: string; expiresIn: string }>(
    async (app, { secret, expiresIn }) => {
        await app.register(jwt, {
            secret,
            sign: { algorithm: 'HS256', expiresIn },
            verify: { algorithms: ['HS256'] },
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