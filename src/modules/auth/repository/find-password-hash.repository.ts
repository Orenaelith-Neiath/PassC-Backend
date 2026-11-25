// src\modules\auth\repository\find-password-hash.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { FindPasswordHash } from '../contract/password-change.contract.js';

export const findPasswordHash =
    (prisma: PrismaClient): FindPasswordHash =>
        async (userId) => {
            const user = await prisma.user.findFirst({
                where: { id: userId, status: 'ACTIVE', deletedAt: null },
                select: { passwordHash: true },
            });
            return user?.passwordHash ?? null;
        };