// src\modules\roles\service\membership.service.ts

import type {
    ChangeMembership,
    FindRole,
    FindUserId,
    GetAccess,
    SetMembership,
    UnsetMembership,
} from '../contract/roles.contract.js';

interface Deps {
    getAccess: GetAccess;
    findRole: FindRole;
    findUserId: FindUserId;
}

const build =
    (
        { getAccess, findRole, findUserId }: Deps,
        apply: (userId: string, roleId: string, actorId: string) => Promise<void>,
    ): ChangeMembership =>
        async (actorId, roleId, username) => {
            const [access, role, userId] = await Promise.all([getAccess(actorId), findRole(roleId), findUserId(username)]);
            if (!role) return 'role-not-found';
            if (!userId) return 'user-not-found';
            if (role.position >= access.top) return 'rank';
            if ((await getAccess(userId)).top >= access.top) return 'user-rank';

            await apply(userId, roleId, actorId);
            return 'ok';
        };

export const assignRole = (deps: Deps & { setMembership: SetMembership }) =>
    build(deps, (userId, roleId, actorId) => deps.setMembership(userId, roleId, actorId));

export const removeRole = (deps: Deps & { unsetMembership: UnsetMembership }) =>
    build(deps, (userId, roleId) => deps.unsetMembership(userId, roleId));