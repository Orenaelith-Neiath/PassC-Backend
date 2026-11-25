// src\modules\auth\service\login.service.ts

import { createHash, randomBytes } from 'node:crypto';
import type { CreateSession, FindCredentials, LoginUser, SignAccessToken } from '../contract/login.contract.js';
import type { PasswordHasher } from '../contract/password.contract.js';

interface Deps {
    findCredentials: FindCredentials;
    hasher: PasswordHasher;
    createSession: CreateSession;
    signAccessToken: SignAccessToken;
    refreshTokenDays: number;
}

export const loginUser = ({ findCredentials, hasher, createSession, signAccessToken, refreshTokenDays }: Deps): LoginUser => {
    // Hash de relleno: si el usuario no existe se verifica contra este, para que tarde lo mismo.
    const dummyHash = hasher.hash(randomBytes(16).toString('hex'));

    return async ({ email, password }, { ip, userAgent }) => {
        const user = await findCredentials(email);
        const passwordOk = await hasher.verify(user?.passwordHash ?? (await dummyHash), password);
        if (!user || !passwordOk || user.status !== 'ACTIVE') return null;

        const refreshToken = randomBytes(32).toString('base64url');
        const expiresAt = new Date(Date.now() + refreshTokenDays * 86_400_000);
        const sessionId = await createSession({
            userId: user.id,
            refreshTokenHash: createHash('sha256').update(refreshToken).digest('hex'),
            ip,
            userAgent,
            expiresAt,
        });

        return {
            accessToken: signAccessToken(user.id, sessionId),
            refreshToken,
            refreshExpiresAt: expiresAt,
            user: { uid: user.uid, username: user.username },
        };
    };
};