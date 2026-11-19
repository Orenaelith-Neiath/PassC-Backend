// src\modules\users\index.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { getOwnProfile } from './repository/get-own-profile.repository.js';
import { updateOwnProfile } from './repository/update-own-profile.repository.js';
import { getPublicProfile } from './repository/get-public-profile.repository.js';
import { ownProfileRoute } from './routes/own-profile.route.js';
import { publicProfileRoute } from './routes/public-profile.route.js';

export interface UsersDeps {
    prisma: PrismaClient;
    authenticate: preHandlerAsyncHookHandler;
}

export const usersModule =
    ({ prisma, authenticate }: UsersDeps) =>
        async (app: FastifyInstance) => {
            await app.register(
                ownProfileRoute({
                    getOwnProfile: getOwnProfile(prisma),
                    updateOwnProfile: updateOwnProfile(prisma),
                    authenticate,
                }),
            );
            await app.register(publicProfileRoute(getPublicProfile(prisma)));
        };