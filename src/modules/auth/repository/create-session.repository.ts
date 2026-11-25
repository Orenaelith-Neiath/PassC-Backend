// src\modules\auth\repository\create-session.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { CreateSession } from '../contract/login.contract.js';

export const createSession =
    (prisma: PrismaClient): CreateSession =>
        async (session) => {
            const { id } = await prisma.session.create({ data: session, select: { id: true } });
            return id;
        };