// src\modules\auth\repository\find-credentials.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { FindCredentials } from '../contract/login.contract.js';

export const findCredentials =
    (prisma: PrismaClient): FindCredentials =>
        (email) =>
            prisma.user.findFirst({
                where: { email, deletedAt: null },
                select: { id: true, uid: true, username: true, passwordHash: true, status: true },
            });