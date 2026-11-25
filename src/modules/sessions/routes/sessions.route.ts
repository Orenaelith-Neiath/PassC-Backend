// src\modules\sessions\routes\sessions.route.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { ListSessions, RevokeOtherSessions, RevokeSession } from '../contract/sessions.contract.js';
import {
    listSessionsController,
    revokeOtherSessionsController,
    revokeSessionController,
} from '../controller/sessions.controller.js';

interface Deps {
    listSessions: ListSessions;
    revokeSession: RevokeSession;
    revokeOtherSessions: RevokeOtherSessions;
    authenticate: preHandlerAsyncHookHandler;
}

export const sessionsRoute =
    ({ listSessions, revokeSession, revokeOtherSessions, authenticate }: Deps) =>
        async (app: FastifyInstance) => {
            const limit = { rateLimit: { max: 30, timeWindow: '1 hour' } };
            app.get('/', { preHandler: authenticate }, listSessionsController(listSessions));
            app.delete('/others', { preHandler: authenticate, config: limit }, revokeOtherSessionsController(revokeOtherSessions));
            app.delete('/:id', { preHandler: authenticate, config: limit }, revokeSessionController(revokeSession));
        };