// src\modules\auth\repository\revoke-family.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { RevokeFamily } from '../contract/refresh.contract.js';

export const revokeFamily =
    (prisma: PrismaClient): RevokeFamily =>
        async (familyId, reason) => {
            await prisma.session.updateMany({
                where: { familyId, revokedAt: null },
                data: { revokedAt: new Date(), revokedReason: reason },
            });
        };