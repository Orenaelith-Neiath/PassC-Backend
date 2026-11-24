// src\modules\roles\repository\has-permission.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { HasPermission } from '../contract/roles.contract.js';

export const hasPermission =
    (prisma: PrismaClient): HasPermission =>
        async (userId, scope, permission) => {
            const count = await prisma.rolePermission.count({
                where: {
                    permission: { scope, key: permission },
                    role: {
                        scope: { in: [scope, '*'] },
                        users: { some: { userId, user: { status: 'ACTIVE', deletedAt: null } } },
                    },
                },
            });
            return count > 0;
        };