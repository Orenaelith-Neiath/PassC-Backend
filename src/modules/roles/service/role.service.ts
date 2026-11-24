// src\modules\roles\service\role.service.ts

import type {
    DeleteRole,
    DeleteRoleRecord,
    FindRole,
    GetAccess,
    UpdateRole,
    UpdateRoleRecord,
} from '../contract/roles.contract.js';

export const updateRole =
    ({ getAccess, findRole, updateRoleRecord }: { getAccess: GetAccess; findRole: FindRole; updateRoleRecord: UpdateRoleRecord }): UpdateRole =>
        async (actorId, roleId, changes) => {
            const [access, role] = await Promise.all([getAccess(actorId), findRole(roleId)]);
            if (!role) return { updated: false, reason: 'not-found' };
            if (role.position >= access.top) return { updated: false, reason: 'rank' };
            if (changes.position !== undefined && changes.position >= access.top) return { updated: false, reason: 'rank' };

            if (changes.permissions) {
                const next = new Set(changes.permissions);
                const current = new Set(role.permissions);
                const changed = [...next].filter((p) => !current.has(p)).concat([...current].filter((p) => !next.has(p)));
                if (!changed.every((p) => access.permissions.has(p))) return { updated: false, reason: 'permissions' };
            }

            const result = await updateRoleRecord(roleId, changes);
            return typeof result === 'string' ? { updated: false, reason: result } : { updated: true, role: result };
        };

export const deleteRole =
    ({ getAccess, findRole, deleteRoleRecord }: { getAccess: GetAccess; findRole: FindRole; deleteRoleRecord: DeleteRoleRecord }): DeleteRole =>
        async (actorId, roleId) => {
            const [access, role] = await Promise.all([getAccess(actorId), findRole(roleId)]);
            if (!role) return 'not-found';
            if (role.position >= access.top) return 'rank';

            await deleteRoleRecord(roleId);
            return 'ok';
        };