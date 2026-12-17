// src\modules\auth\repository\revoke-session.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { RevokeSession } from '../contract/logout.contract.js';

/** Logout: cierra la familia completa del token (el login de ese dispositivo y sus rotaciones). */
export const revokeSession =
    (prisma: PrismaClient): RevokeSession =>
        async (refreshTokenHash) => {
            const session = await prisma.session.findUnique({
                where: { refreshTokenHash },
                select: { familyId: true },
            });
            if (!session) return;

            await prisma.session.updateMany({
                where: { familyId: session.familyId, revokedAt: null },
                data: { revokedAt: new Date(), revokedReason: 'LOGOUT' },
            });
        };