// src\modules\sessions\repository\sessions.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { ListSessions, RevokeOtherSessions, RevokeSession, IsSessionActive } from '../contract/sessions.contract.js';

export const listSessions =
    (prisma: PrismaClient): ListSessions =>
        async (userId, currentSessionId) => {
            const sessions = await prisma.session.findMany({
                where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
                orderBy: { createdAt: 'desc' },
                select: { id: true, ip: true, userAgent: true, createdAt: true, expiresAt: true },
            });
            return sessions.map((s) => ({ ...s, current: s.id === currentSessionId }));
        };

export const revokeSession =
    (prisma: PrismaClient): RevokeSession =>
        async (userId, sessionId) => {
            const { count } = await prisma.session.updateMany({
                where: { id: sessionId, userId, revokedAt: null },
                data: { revokedAt: new Date() },
            });
            return count === 1;
        };

export const revokeOtherSessions =
    (prisma: PrismaClient): RevokeOtherSessions =>
        async (userId, currentSessionId) => {
            const { count } = await prisma.session.updateMany({
                where: { userId, revokedAt: null, id: { not: currentSessionId } },
                data: { revokedAt: new Date() },
            });
            return count;
        };

export const isSessionActive =
    (prisma: PrismaClient): IsSessionActive =>
        async (userId, sessionId) => {
            const session = await prisma.session.findFirst({
                where: {
                    id: sessionId,
                    userId,
                    revokedAt: null,
                    expiresAt: { gt: new Date() },
                    user: { status: 'ACTIVE', deletedAt: null },
                },
                select: { id: true },
            });
            return session !== null;
        };