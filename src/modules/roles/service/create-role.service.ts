// src\modules\roles\service\create-role.service.ts

import type { CreateRole, GetAccess, InsertRole } from '../contract/roles.contract.js';

export const createRole =
    ({ getAccess, insertRole }: { getAccess: GetAccess; insertRole: InsertRole }): CreateRole =>
        async (actorId, input) => {
            const access = await getAccess(actorId);
            if (input.position >= access.top) return { created: false, reason: 'rank' };
            if (!input.permissions.every((p) => access.permissions.has(p))) return { created: false, reason: 'permissions' };

            const result = await insertRole(input);
            return typeof result === 'string' ? { created: false, reason: result } : { created: true, role: result };
        };