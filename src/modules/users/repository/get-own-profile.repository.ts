// src\modules\users\repository\get-own-profile.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { GetOwnProfile } from '../contract/profile.contract.js';

export const getOwnProfile =
    (prisma: PrismaClient): GetOwnProfile =>
        async (userId) => {
            const user = await prisma.user.findFirst({
                where: { id: userId, status: 'ACTIVE', deletedAt: null },
                select: {
                    uid: true,
                    username: true,
                    profile: {
                        select: { realName: true, alias: true, birthDate: true, gender: true, description: true, profileImage: true },
                    },
                },
            });
            if (!user) return null;

            const p = user.profile;
            return {
                uid: user.uid,
                username: user.username,
                realName: p?.realName ?? null,
                alias: p?.alias ?? null,
                birthDate: p?.birthDate?.toISOString().slice(0, 10) ?? null,
                gender: p?.gender ?? null,
                description: p?.description ?? null,
                profileImage: p?.profileImage ?? null,
            };
        };