// src\modules\roles\repository\list-roles.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { ListRoles } from '../contract/roles.contract.js';

export const listRoles =
    (prisma: PrismaClient): ListRoles =>
        async () => {
            const roles = await prisma.role.findMany({
                where: { scope: { in: ['passc', '*'] } },
                orderBy: { position: 'desc' },
                select: {
                    id: true,
                    scope: true,
                    name: true,
                    position: true,
                    permissions: { select: { permission: { select: { scope: true, key: true } } } },
                },
            });
            return roles.map((r) => ({
                ...r,
                permissions: r.permissions.map((p) => `${p.permission.scope}:${p.permission.key}`),
            }));
        };