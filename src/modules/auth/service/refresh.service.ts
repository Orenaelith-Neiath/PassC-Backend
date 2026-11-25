// src\modules\auth\service\refresh.service.ts

import { createHash, randomBytes } from 'node:crypto';
import type { SignAccessToken } from '../contract/login.contract.js';
import type { FindSession, RefreshSession, RevokeUserSessions, RotateSession } from '../contract/refresh.contract.js';

interface Deps {
    findSession: FindSession;
    rotateSession: RotateSession;
    revokeUserSessions: RevokeUserSessions;
    signAccessToken: SignAccessToken;
    refreshTokenDays: number;
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export const refreshSession =
    ({ findSession, rotateSession, revokeUserSessions, signAccessToken, refreshTokenDays }: Deps): RefreshSession =>
        async (token, { ip, userAgent }) => {
            const session = await findSession(sha256(token));
            if (!session) return null;

            if (session.revokedAt) {
                await revokeUserSessions(session.userId); // token ya usado: posible robo, se cierran todas
                return null;
            }

            const { user } = session;
            if (session.expiresAt <= new Date() || user.status !== 'ACTIVE' || user.deletedAt) return null;

            const refreshToken = randomBytes(32).toString('base64url');
            const refreshExpiresAt = new Date(Date.now() + refreshTokenDays * 86_400_000);
            const newSessionId = await rotateSession(session.id, {
                userId: session.userId,
                refreshTokenHash: sha256(refreshToken),
                ip,
                userAgent,
                expiresAt: refreshExpiresAt,
            });
            if (!newSessionId) return null;

            return {
                accessToken: signAccessToken(session.userId, newSessionId),
                refreshToken,
                refreshExpiresAt,
                user: { uid: user.uid, username: user.username },
            };
        };