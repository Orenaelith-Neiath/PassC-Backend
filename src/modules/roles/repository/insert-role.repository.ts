// src\modules\roles\repository\insert-role.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { InsertRole } from '../contract/roles.contract.js';

export const insertRole =
    (prisma: PrismaClient, scope: string): InsertRole =>
        async ({ name, position, permissions }) => {
            const found = await prisma.permission.findMany({
                where: { scope, key: { in: permissions } },
                select: { id: true },
            });
            if (found.length !== permissions.length) return 'unknown-permission';

            try {
                const role = await prisma.role.create({
                    data: { scope, name, position, permissions: { create: found.map((p) => ({ permissionId: p.id })) } },
                    select: { id: true, scope: true, name: true, position: true },
                });
                return { ...role, permissions: permissions.map((key) => `${scope}:${key}`) };
            } catch (e) {
                if ((e as { code?: string }).code === 'P2002') return 'name-taken';
                throw e;
            }
        };