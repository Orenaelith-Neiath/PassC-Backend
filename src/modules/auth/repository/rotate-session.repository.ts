// src\modules\auth\repository\rotate-session.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { RotateSession } from '../contract/refresh.contract.js';

export const rotateSession =
    (prisma: PrismaClient): RotateSession =>
        (oldSessionId, next) =>
            prisma.$transaction(async (tx) => {
                const { count } = await tx.session.updateMany({
                    where: { id: oldSessionId, revokedAt: null },
                    data: { revokedAt: new Date() },
                });
                if (count === 0) return null; // otro refresh ganó la carrera
                const { id } = await tx.session.create({ data: next, select: { id: true } });
                return id;
            });