// src\modules\roles\repository\membership.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { SetMembership, UnsetMembership } from '../contract/roles.contract.js';

export const setMembership =
    (prisma: PrismaClient): SetMembership =>
        async (userId, roleId, assignedByUserId) => {
            await prisma.userRole.upsert({
                where: { userId_roleId: { userId, roleId } },
                create: { userId, roleId, assignedByUserId },
                update: {},
            });
        };

export const unsetMembership =
    (prisma: PrismaClient): UnsetMembership =>
        async (userId, roleId) => {
            await prisma.userRole.deleteMany({ where: { userId, roleId } });
        };