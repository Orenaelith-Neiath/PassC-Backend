// src\modules\auth\repository\find-current-user.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { GetCurrentUser } from '../contract/me.contract.js';

export const findCurrentUser =
    (prisma: PrismaClient): GetCurrentUser =>
        (userId) =>
            prisma.user.findFirst({
                where: { id: userId, status: 'ACTIVE', deletedAt: null },
                select: { uid: true, username: true, email: true },
            });