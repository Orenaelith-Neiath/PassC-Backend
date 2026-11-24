// src\modules\roles\repository\find-user-id.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { FindUserId } from '../contract/roles.contract.js';

export const findUserId =
    (prisma: PrismaClient): FindUserId =>
        async (username) => {
            const user = await prisma.user.findFirst({
                where: { username, status: 'ACTIVE', deletedAt: null },
                select: { id: true },
            });
            return user?.id ?? null;
        };