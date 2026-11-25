// src\modules\users\routes\admin.route.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { ChangeStatus, ListUsers } from '../contract/admin.contract.js';
import { changeStatusController, listUsersController } from '../controller/admin.controller.js';

interface Deps {
    listUsers: ListUsers;
    changeStatus: ChangeStatus;
    authenticate: preHandlerAsyncHookHandler;
    authorize: (permission: string) => preHandlerAsyncHookHandler;
}

export const adminRoute =
    ({ listUsers, changeStatus, authenticate, authorize }: Deps) =>
        async (app: FastifyInstance) => {
            app.get('/', { preHandler: [authenticate, authorize('users:read')] }, listUsersController(listUsers));
            app.put(
                '/:username/status',
                {
                    preHandler: [authenticate, authorize('users:suspend')],
                    bodyLimit: 256,
                    config: { rateLimit: { max: 60, timeWindow: '1 hour' } },
                },
                changeStatusController(changeStatus),
            );
        };