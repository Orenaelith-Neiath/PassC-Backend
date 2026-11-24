// src\modules\roles\repository\get-access.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { GetAccess } from '../contract/roles.contract.js';

export const getAccess =
    (prisma: PrismaClient, scope: string): GetAccess =>
        async (userId) => {
            const roles = await prisma.role.findMany({
                where: {
                    scope: { in: [scope, '*'] },
                    users: { some: { userId, user: { status: 'ACTIVE', deletedAt: null } } },
                },
                select: { position: true, permissions: { select: { permission: { select: { scope: true, key: true } } } } },
            });

            const permissions = new Set<string>();
            for (const role of roles) {
                for (const { permission } of role.permissions) {
                    if (permission.scope === scope) permissions.add(permission.key);
                }
            }
            return { top: Math.max(-1, ...roles.map((r) => r.position)), permissions };
        };