// src\modules\sessions\index.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { listSessions, revokeOtherSessions, revokeSession } from './repository/sessions.repository.js';
import { sessionsRoute } from './routes/sessions.route.js';

export interface SessionsDeps {
    prisma: PrismaClient;
    authenticate: preHandlerAsyncHookHandler;
}

export const sessionsModule =
    ({ prisma, authenticate }: SessionsDeps) =>
        async (app: FastifyInstance) => {
            await app.register(
                sessionsRoute({
                    listSessions: listSessions(prisma),
                    revokeSession: revokeSession(prisma),
                    revokeOtherSessions: revokeOtherSessions(prisma),
                    authenticate,
                }),
            );
        };

export { isSessionActive } from './repository/sessions.repository.js';