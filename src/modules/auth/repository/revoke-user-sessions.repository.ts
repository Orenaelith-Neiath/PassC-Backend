// src\modules\auth\repository\revoke-user-sessions.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { RevokeUserSessions } from '../contract/refresh.contract.js';

export const revokeUserSessions =
    (prisma: PrismaClient): RevokeUserSessions =>
        async (userId) => {
            await prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
        };