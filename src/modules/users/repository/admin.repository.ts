// src\modules\users\repository\admin.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { FindTarget, ListUsers, SetStatus } from '../contract/admin.contract.js';

export const listUsers =
    (prisma: PrismaClient): ListUsers =>
        async ({ page, limit, status, q }) => {
            const rows = await prisma.user.findMany({
                where: {
                    deletedAt: null,
                    status,
                    ...(q && {
                        OR: [{ username: { contains: q } }, { email: { contains: q } }, { uid: { contains: q.toUpperCase() } }],
                    }),
                },
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit + 1,
                select: { uid: true, username: true, email: true, status: true, createdAt: true },
            });
            return { items: rows.slice(0, limit), hasMore: rows.length > limit };
        };

export const findTarget =
    (prisma: PrismaClient): FindTarget =>
        (username) =>
            prisma.user.findFirst({ where: { username, deletedAt: null }, select: { id: true } });

export const setStatus =
    (prisma: PrismaClient): SetStatus =>
        async (userId, status) => {
            await prisma.$transaction([
                prisma.user.update({ where: { id: userId }, data: { status } }),
                ...(status === 'ACTIVE'
                    ? []
                    : [
                          prisma.session.updateMany({
                              where: { userId, revokedAt: null },
                              data: { revokedAt: new Date(), revokedReason: 'ACCOUNT_STATUS' },
                          }),
                      ]),
            ]);
        };