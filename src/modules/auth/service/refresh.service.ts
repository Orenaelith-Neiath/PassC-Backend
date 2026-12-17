// src\modules\auth\service\refresh.service.ts

import { createHash, randomBytes } from 'node:crypto';
import type { SignAccessToken } from '../contract/login.contract.js';
import type { FindSession, RefreshSession, RevokeFamily, RotateSession } from '../contract/refresh.contract.js';

interface Deps {
    findSession: FindSession;
    rotateSession: RotateSession;
    revokeFamily: RevokeFamily;
    signAccessToken: SignAccessToken;
    refreshTokenDays: number;
    /** Segundos en que un refresh token recién rotado aún se acepta (reintentos y pestañas simultáneas). */
    reuseGraceSeconds: number;
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export const refreshSession =
    ({
        findSession,
        rotateSession,
        revokeFamily,
        signAccessToken,
        refreshTokenDays,
        reuseGraceSeconds,
    }: Deps): RefreshSession =>
        async (token, { ip, userAgent }) => {
            const session = await findSession(sha256(token));
            if (!session) return null;

            const graceMs = reuseGraceSeconds * 1000;

            if (session.revokedAt) {
                // Cerrada a propósito (logout, cambio de contraseña, administración...): no sirve, sin castigar a nadie más.
                if (session.revokedReason !== 'ROTATED') return null;
                // Rotada hace tiempo y vuelve a aparecer: token robado. Se cierra solo la cadena de ese dispositivo.
                if (Date.now() - session.revokedAt.getTime() > graceMs) {
                    await revokeFamily(session.familyId, 'REUSE_DETECTED');
                    return null;
                }
                // Rotada hace segundos: reintento o pestañas simultáneas. rotateSession lo resuelve con una sesión hermana.
            }

            const { user } = session;
            if (session.expiresAt <= new Date() || user.status !== 'ACTIVE' || user.deletedAt) return null;

            const refreshToken = randomBytes(32).toString('base64url');
            const refreshExpiresAt = new Date(Date.now() + refreshTokenDays * 86_400_000);
            const newSessionId = await rotateSession(
                session.id,
                {
                    userId: session.userId,
                    familyId: session.familyId,
                    refreshTokenHash: sha256(refreshToken),
                    ip,
                    userAgent,
                    expiresAt: refreshExpiresAt,
                },
                graceMs,
            );
            if (!newSessionId) return null;

            return {
                accessToken: signAccessToken(session.userId, newSessionId),
                refreshToken,
                refreshExpiresAt,
                user: { uid: user.uid, username: user.username },
            };
        };