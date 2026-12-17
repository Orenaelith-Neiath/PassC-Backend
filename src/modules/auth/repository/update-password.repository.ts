// src\modules\auth\repository\update-password.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { UpdatePassword } from '../contract/password-change.contract.js';

export const updatePassword =
    (prisma: PrismaClient): UpdatePassword =>
        async (userId, passwordHash, keepSessionId) => {
            await prisma.$transaction([
                prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
                prisma.session.updateMany({
                    where: { userId, revokedAt: null, id: { not: keepSessionId } },
                    data: { revokedAt: new Date(), revokedReason: 'PASSWORD_CHANGED' },
                }),
            ]);
        };