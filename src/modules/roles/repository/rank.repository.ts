// src\modules\roles\repository\rank.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';

/** Rango del usuario: la posición de su rol más alto (-1 si no tiene roles). No depende de su estado. */
export const userRank =
    (prisma: PrismaClient, scope: string) =>
        async (userId: string): Promise<number> => {
            const { _max } = await prisma.role.aggregate({
                where: { scope: { in: [scope, '*'] }, users: { some: { userId } } },
                _max: { position: true },
            });
            return _max.position ?? -1;
        };