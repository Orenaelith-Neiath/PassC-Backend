// src\modules\users\repository\change-identifier.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { ChangeIdentifier } from '../contract/identifier.contract.js';

const change =
    (prisma: PrismaClient, field: 'username' | 'uid'): ChangeIdentifier =>
        async (userId, value) => {
            try {
                const { count } = await prisma.user.updateMany({
                    where: { id: userId, status: 'ACTIVE', deletedAt: null },
                    data: field === 'username' ? { username: value } : { uid: value },
                });
                return count === 1 ? 'updated' : 'unauthorized';
            } catch (e) {
                if ((e as { code?: string }).code === 'P2002') return 'taken'; // índice único
                throw e;
            }
        };

export const changeUsername = (prisma: PrismaClient) => change(prisma, 'username');
export const changeUid = (prisma: PrismaClient) => change(prisma, 'uid');