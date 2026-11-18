// src\plugins\authenticate.ts

import fp from 'fastify-plugin';
import type { preHandlerAsyncHookHandler } from 'fastify';

declare module 'fastify' {
    interface FastifyInstance {
        authenticate: preHandlerAsyncHookHandler;
    }
}

export default fp(
    async (app) => {
        app.decorate('authenticate', async (req, reply) => {
            try {
                await req.jwtVerify();
            } catch {
                return reply.code(401).send({ error: 'No autorizado' });
            }
        });
    },
    { name: 'authenticate', dependencies: ['jwt'] },
);