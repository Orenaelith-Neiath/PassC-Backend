// src\modules\roles\index.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { getAccess } from './repository/get-access.repository.js';
import { insertRole } from './repository/insert-role.repository.js';
import { listRoles } from './repository/list-roles.repository.js';
import { findRole } from './repository/find-role.repository.js';
import { findUserId } from './repository/find-user-id.repository.js';
import { setMembership, unsetMembership } from './repository/membership.repository.js';
import { updateRoleRecord } from './repository/update-role.repository.js';
import { deleteRoleRecord } from './repository/delete-role.repository.js';
import { createRole } from './service/create-role.service.js';
import { assignRole, removeRole } from './service/membership.service.js';
import { deleteRole, updateRole } from './service/role.service.js';
import { createRoleRoute } from './routes/create-role.route.js';
import { listRolesRoute } from './routes/list-roles.route.js';
import { membershipRoute } from './routes/membership.route.js';
import { roleRoute } from './routes/role.route.js';

export { hasPermission } from './repository/has-permission.repository.js';
export { userRank } from './repository/rank.repository.js';

const SCOPE = 'passc';

export interface RolesDeps {
    prisma: PrismaClient;
    authenticate: preHandlerAsyncHookHandler;
    authorize: (permission: string) => preHandlerAsyncHookHandler;
}

export const rolesModule =
    ({ prisma, authenticate, authorize }: RolesDeps) =>
        async (app: FastifyInstance) => {
            const access = getAccess(prisma, SCOPE);
            const find = findRole(prisma, SCOPE);
            const create = createRole({ getAccess: access, insertRole: insertRole(prisma, SCOPE) });
            const members = { getAccess: access, findRole: find, findUserId: findUserId(prisma) };
            const assign = assignRole({ ...members, setMembership: setMembership(prisma) });
            const remove = removeRole({ ...members, unsetMembership: unsetMembership(prisma) });
            const update = updateRole({ getAccess: access, findRole: find, updateRoleRecord: updateRoleRecord(prisma, SCOPE) });
            const del = deleteRole({ getAccess: access, findRole: find, deleteRoleRecord: deleteRoleRecord(prisma) });

            await app.register(listRolesRoute({ listRoles: listRoles(prisma), authenticate, authorize }));
            await app.register(createRoleRoute({ createRole: create, authenticate, authorize }));
            await app.register(membershipRoute({ assignRole: assign, removeRole: remove, authenticate, authorize }));
            await app.register(roleRoute({ updateRole: update, deleteRole: del, authenticate, authorize }));
        };