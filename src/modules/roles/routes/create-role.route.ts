// src\modules\roles\routes\create-role.route.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { CreateRole } from '../contract/roles.contract.js';
import { createRoleController } from '../controller/create-role.controller.js';

interface Deps {
    createRole: CreateRole;
    authenticate: preHandlerAsyncHookHandler;
    authorize: (permission: string) => preHandlerAsyncHookHandler;
}

export const createRoleRoute =
    ({ createRole, authenticate, authorize }: Deps) =>
        async (app: FastifyInstance) => {
            app.post(
                '/',
                {
                    preHandler: [authenticate, authorize('roles:manage')],
                    bodyLimit: 2048,
                    config: { rateLimit: { max: 20, timeWindow: '1 hour' } },
                },
                createRoleController(createRole),
            );
        };