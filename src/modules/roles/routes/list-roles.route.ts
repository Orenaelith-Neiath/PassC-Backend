import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { ListRoles } from '../contract/roles.contract.js';
import { listRolesController } from '../controller/list-roles.controller.js';

interface Deps {
    listRoles: ListRoles;
    authenticate: preHandlerAsyncHookHandler;
    authorize: (permission: string) => preHandlerAsyncHookHandler;
}

export const listRolesRoute =
    ({ listRoles, authenticate, authorize }: Deps) =>
        async (app: FastifyInstance) => {
            app.get('/', { preHandler: [authenticate, authorize('roles:manage')] }, listRolesController(listRoles));
        };