// src\modules\auth\index.ts

import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { PasswordHasher } from './contract/password.contract.js';
import type { SignAccessToken } from './contract/login.contract.js';
import { createUser } from './repository/create-user.repository.js';
import { findCredentials } from './repository/find-credentials.repository.js';
import { createSession } from './repository/create-session.repository.js';
import { registerUser } from './service/register.service.js';
import { loginUser } from './service/login.service.js';
import { registerRoute } from './routes/register.route.js';
import { loginRoute } from './routes/login.route.js';

export interface AuthDeps {
    prisma: PrismaClient;
    hasher: PasswordHasher;
    signAccessToken: SignAccessToken;
    refreshTokenDays: number;
}

export const authModule =
    ({ prisma, hasher, signAccessToken, refreshTokenDays }: AuthDeps) =>
        async (app: FastifyInstance) => {
            const register = registerUser({ createUser: createUser(prisma), hasher });
            const login = loginUser({
                findCredentials: findCredentials(prisma),
                hasher,
                createSession: createSession(prisma),
                signAccessToken,
                refreshTokenDays,
            });
            await app.register(registerRoute(register));
            await app.register(loginRoute(login));
        };