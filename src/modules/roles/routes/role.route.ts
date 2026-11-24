// src\modules\roles\routes\role.route.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { DeleteRole, UpdateRole } from '../contract/roles.contract.js';
import { deleteRoleController, updateRoleController } from '../controller/role.controller.js';

interface Deps {
    updateRole: UpdateRole;
    deleteRole: DeleteRole;
    authenticate: preHandlerAsyncHookHandler;
    authorize: (permission: string) => preHandlerAsyncHookHandler;
}

export const roleRoute =
    ({ updateRole, deleteRole, authenticate, authorize }: Deps) =>
        async (app: FastifyInstance) => {
            const opts = {
                preHandler: [authenticate, authorize('roles:manage')],
                bodyLimit: 2048,
                config: { rateLimit: { max: 30, timeWindow: '1 hour' } },
            };
            app.patch('/:roleId', opts, updateRoleController(updateRole));
            app.delete('/:roleId', opts, deleteRoleController(deleteRole));
        };