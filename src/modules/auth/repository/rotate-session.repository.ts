// src\modules\auth\repository\rotate-session.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { RotateSession } from '../contract/refresh.contract.js';

export const rotateSession =
    (prisma: PrismaClient): RotateSession =>
        (oldSessionId, next, graceMs) =>
            prisma.$transaction(async (tx) => {
                const now = new Date();
                const { count } = await tx.session.updateMany({
                    where: { id: oldSessionId, revokedAt: null },
                    data: { revokedAt: now, revokedReason: 'ROTATED' },
                });

                if (count === 0) {
                    // Otro refresh llegó antes (reintento o dos pestañas). Solo se acepta si la rotó hace muy poco;
                    // en ese caso se crea una sesión hermana y la vieja no se toca.
                    const old = await tx.session.findUnique({
                        where: { id: oldSessionId },
                        select: { revokedAt: true, revokedReason: true },
                    });
                    const rotatedAt = old?.revokedReason === 'ROTATED' ? old.revokedAt : null;
                    if (!rotatedAt || now.getTime() - rotatedAt.getTime() > graceMs) return null;
                }

                const { id } = await tx.session.create({ data: next, select: { id: true } });
                return id;
            });