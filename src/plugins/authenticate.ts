// src\plugins\authenticate.ts

import type { preHandlerAsyncHookHandler } from 'fastify';

type IsSessionActive = (userId: string, sessionId: string) => Promise<boolean>;

export const createAuthenticate =
    (isSessionActive: IsSessionActive): preHandlerAsyncHookHandler =>
        async (req, reply) => {
            try {
                await req.jwtVerify();
            } catch {
                return reply.code(401).send({ error: 'No autorizado' });
            }
            if (!(await isSessionActive(req.user.sub, req.user.sid))) {
                return reply.code(401).send({ error: 'No autorizado' });
            }
        };