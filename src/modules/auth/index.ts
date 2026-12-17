// src\modules\auth\index.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { PasswordHasher } from './contract/password.contract.js';
import type { SignAccessToken } from './contract/login.contract.js';
import type { AuthRepositories } from './contract/repositories.contract.js';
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

export { createAuthRepositories } from './repository/auth.repositories.js';
export type { AuthRepositories } from './contract/repositories.contract.js';

export interface AuthDeps {
    repositories: AuthRepositories;
    hasher: PasswordHasher;
    signAccessToken: SignAccessToken;
    refreshTokenDays: number;
    reuseGraceSeconds: number;
    cookieSecure: boolean;
    authenticate: preHandlerAsyncHookHandler;
}

export const authModule =
    ({
        repositories: repo,
        hasher,
        signAccessToken,
        refreshTokenDays,
        reuseGraceSeconds,
        cookieSecure,
        authenticate,
    }: AuthDeps) =>
        async (app: FastifyInstance) => {
            const register = registerUser({ createUser: repo.createUser, hasher });
            const login = loginUser({
                findCredentials: repo.findCredentials,
                hasher,
                createSession: repo.createSession,
                signAccessToken,
                refreshTokenDays,
            });
            const refresh = refreshSession({
                findSession: repo.findSession,
                rotateSession: repo.rotateSession,
                revokeFamily: repo.revokeFamily,
                signAccessToken,
                refreshTokenDays,
                reuseGraceSeconds,
            });
            const logout = logoutSession({ revokeSession: repo.revokeSession });
            const change = changePassword({
                findPasswordHash: repo.findPasswordHash,
                updatePassword: repo.updatePassword,
                hasher,
            });

            await app.register(registerRoute(register));
            await app.register(loginRoute(login, cookieSecure));
            await app.register(refreshRoute(refresh, cookieSecure));
            await app.register(logoutRoute(logout));
            await app.register(meRoute(repo.findCurrentUser, authenticate));
            await app.register(passwordRoute(change, authenticate));
        };