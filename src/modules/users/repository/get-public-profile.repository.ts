// src\modules\users\repository\get-public-profile.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { GetPublicProfile } from '../contract/public-profile.contract.js';

export const getPublicProfile =
    (prisma: PrismaClient): GetPublicProfile =>
        async (username) => {
            const user = await prisma.user.findFirst({
                where: { username, status: 'ACTIVE', deletedAt: null },
                select: {
                    uid: true,
                    username: true,
                    profile: { select: { alias: true, description: true, profileImage: true } },
                },
            });
            if (!user) return null;

            return {
                uid: user.uid,
                username: user.username,
                alias: user.profile?.alias ?? null,
                description: user.profile?.description ?? null,
                profileImage: user.profile?.profileImage ?? null,
            };
        };