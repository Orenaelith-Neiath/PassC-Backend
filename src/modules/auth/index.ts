// src\modules\auth\index.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { PasswordHasher } from './contract/password.contract.js';
import type { SignAccessToken } from './contract/login.contract.js';
import { createUser } from './repository/create-user.repository.js';
import { findCredentials } from './repository/find-credentials.repository.js';
import { createSession } from './repository/create-session.repository.js';
import { findSession } from './repository/find-session.repository.js';
import { rotateSession } from './repository/rotate-session.repository.js';
import { revokeUserSessions } from './repository/revoke-user-sessions.repository.js';
import { revokeSession } from './repository/revoke-session.repository.js';
import { findCurrentUser } from './repository/find-current-user.repository.js';
import { findPasswordHash } from './repository/find-password-hash.repository.js';
import { updatePassword } from './repository/update-password.repository.js';
import { registerUser } from './service/register.service.js';
import { loginUser } from './service/login.service.js';
import { refreshSession } from './service/refresh.service.js';
import { logoutSession } from './service/logout.service.js';
import { changePassword } from './service/change-password.service.js';
import { registerRoute } from './routes/register.route.js';
import { loginRoute } from './routes/login.route.js';
import { refreshRoute } from './routes/refresh.route.js';
import { logoutRoute } from './routes/logout.route.js';
import { meRoute } from './routes/me.route.js';
import { passwordRoute } from './routes/password.route.js';

export interface AuthDeps {
    prisma: PrismaClient;
    hasher: PasswordHasher;
    signAccessToken: SignAccessToken;
    refreshTokenDays: number;
    cookieSecure: boolean;
    authenticate: preHandlerAsyncHookHandler;
}

export const authModule =
    ({ prisma, hasher, signAccessToken, refreshTokenDays, cookieSecure, authenticate }: AuthDeps) =>
        async (app: FastifyInstance) => {
            const register = registerUser({ createUser: createUser(prisma), hasher });
            const login = loginUser({
                findCredentials: findCredentials(prisma),
                hasher,
                createSession: createSession(prisma),
                signAccessToken,
                refreshTokenDays,
            });
            const refresh = refreshSession({
                findSession: findSession(prisma),
                rotateSession: rotateSession(prisma),
                revokeUserSessions: revokeUserSessions(prisma),
                signAccessToken,
                refreshTokenDays,
            });
            const logout = logoutSession({ revokeSession: revokeSession(prisma) });
            const change = changePassword({
                findPasswordHash: findPasswordHash(prisma),
                updatePassword: updatePassword(prisma),
                hasher,
            });

            await app.register(registerRoute(register));
            await app.register(loginRoute(login, cookieSecure));
            await app.register(refreshRoute(refresh, cookieSecure));
            await app.register(logoutRoute(logout));
            await app.register(meRoute(findCurrentUser(prisma), authenticate));
            await app.register(passwordRoute(change, authenticate));
        };