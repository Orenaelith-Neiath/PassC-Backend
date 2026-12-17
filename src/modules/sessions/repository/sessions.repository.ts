// src\modules\sessions\repository\sessions.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { ListSessions, RevokeOtherSessions, RevokeSession, IsSessionActive } from '../contract/sessions.contract.js';

export const listSessions =
    (prisma: PrismaClient): ListSessions =>
        async (userId, currentSessionId) => {
            const rows = await prisma.session.findMany({
                where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
                orderBy: { createdAt: 'desc' },
                select: { id: true, familyId: true, ip: true, userAgent: true, createdAt: true, expiresAt: true },
            });

            // Una fila por dispositivo (familia): la más reciente. "current" = la familia de la sesión actual.
            const currentFamily = rows.find((s) => s.id === currentSessionId)?.familyId;
            const seen = new Set<string>();
            const devices: Awaited<ReturnType<ListSessions>> = [];
            for (const { familyId, ...session } of rows) {
                if (seen.has(familyId)) continue;
                seen.add(familyId);
                devices.push({ ...session, current: familyId === currentFamily });
            }
            return devices;
        };

export const revokeSession =
    (prisma: PrismaClient): RevokeSession =>
        async (userId, sessionId) => {
            const session = await prisma.session.findFirst({
                where: { id: sessionId, userId },
                select: { familyId: true },
            });
            if (!session) return false;

            const { count } = await prisma.session.updateMany({
                where: { familyId: session.familyId, userId, revokedAt: null },
                data: { revokedAt: new Date(), revokedReason: 'USER_REVOKED' },
            });
            return count > 0;
        };

export const revokeOtherSessions =
    (prisma: PrismaClient): RevokeOtherSessions =>
        async (userId, currentSessionId) => {
            const current = await prisma.session.findFirst({
                where: { id: currentSessionId, userId },
                select: { familyId: true },
            });
            const { count } = await prisma.session.updateMany({
                where: {
                    userId,
                    revokedAt: null,
                    id: { not: currentSessionId },
                    ...(current && { familyId: { not: current.familyId } }),
                },
                data: { revokedAt: new Date(), revokedReason: 'USER_REVOKED' },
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