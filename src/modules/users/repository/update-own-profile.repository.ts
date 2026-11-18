// src\modules\users\repository\update-own-profile.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { UpdateOwnProfile } from '../contract/profile.contract.js';

export const updateOwnProfile =
    (prisma: PrismaClient): UpdateOwnProfile =>
        async (userId, changes) => {
            const user = await prisma.user.findFirst({
                where: { id: userId, status: 'ACTIVE', deletedAt: null },
                select: { id: true },
            });
            if (!user) return false;

            await prisma.profile.upsert({ where: { userId }, create: { userId, ...changes }, update: changes });
            return true;
        };