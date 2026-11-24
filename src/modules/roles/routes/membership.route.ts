// src\modules\roles\routes\membership.route.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { ChangeMembership } from '../contract/roles.contract.js';
import { membershipController } from '../controller/membership.controller.js';

interface Deps {
    assignRole: ChangeMembership;
    removeRole: ChangeMembership;
    authenticate: preHandlerAsyncHookHandler;
    authorize: (permission: string) => preHandlerAsyncHookHandler;
}

export const membershipRoute =
    ({ assignRole, removeRole, authenticate, authorize }: Deps) =>
        async (app: FastifyInstance) => {
            const opts = {
                preHandler: [authenticate, authorize('roles:assign')],
                bodyLimit: 1024,
                config: { rateLimit: { max: 60, timeWindow: '1 hour' } },
            };
            app.put('/:roleId/members/:username', opts, membershipController(assignRole));
            app.delete('/:roleId/members/:username', opts, membershipController(removeRole));
        };