// src\modules\roles\repository\update-role.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { UpdateRoleRecord } from '../contract/roles.contract.js';

export const updateRoleRecord =
    (prisma: PrismaClient, scope: string): UpdateRoleRecord =>
        async (roleId, { name, position, permissions }) => {
            const found = permissions && (await prisma.permission.findMany({ where: { scope, key: { in: permissions } }, select: { id: true } }));
            if (permissions && found && found.length !== permissions.length) return 'unknown-permission';

            try {
                const role = await prisma.role.update({
                    where: { id: roleId },
                    data: {
                        name,
                        position,
                        permissions: found && { deleteMany: {}, create: found.map((p) => ({ permissionId: p.id })) },
                    },
                    select: {
                        id: true,
                        scope: true,
                        name: true,
                        position: true,
                        permissions: { select: { permission: { select: { scope: true, key: true } } } },
                    },
                });
                return { ...role, permissions: role.permissions.map((p) => `${p.permission.scope}:${p.permission.key}`) };
            } catch (e) {
                if ((e as { code?: string }).code === 'P2002') return 'name-taken';
                throw e;
            }
        };