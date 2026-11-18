// src\modules\auth\index.ts

import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { PasswordHasher } from './contract/password.contract.js';
import { createUser } from './repository/create-user.repository.js';
import { registerUser } from './service/register.service.js';
import { registerRoute } from './routes/register.route.js';

export interface AuthDeps {
    prisma: PrismaClient;
    hasher: PasswordHasher;
}

export const authModule =
    ({ prisma, hasher }: AuthDeps) =>
        async (app: FastifyInstance) => {
            const register = registerUser({ createUser: createUser(prisma), hasher });
            await app.register(registerRoute(register));
        };