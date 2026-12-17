// src\modules\auth\repository\find-session.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { FindSession } from '../contract/refresh.contract.js';

export const findSession =
    (prisma: PrismaClient): FindSession =>
        (refreshTokenHash) =>
            prisma.session.findUnique({
                where: { refreshTokenHash },
                select: {
                    id: true,
                    userId: true,
                    familyId: true,
                    expiresAt: true,
                    revokedAt: true,
                    revokedReason: true,
                    user: { select: { uid: true, username: true, status: true, deletedAt: true } },
                },
            });