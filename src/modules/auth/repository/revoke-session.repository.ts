// src\modules\auth\repository\revoke-session.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { RevokeSession } from '../contract/logout.contract.js';

export const revokeSession =
    (prisma: PrismaClient): RevokeSession =>
        async (refreshTokenHash) => {
            await prisma.session.updateMany({
                where: { refreshTokenHash, revokedAt: null },
                data: { revokedAt: new Date() },
            });
        };