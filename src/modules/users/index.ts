// src\modules\users\index.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { GetRank } from './contract/admin.contract.js';
import { getOwnProfile } from './repository/get-own-profile.repository.js';
import { updateOwnProfile } from './repository/update-own-profile.repository.js';
import { getPublicProfile } from './repository/get-public-profile.repository.js';
import { changeUsername, changeUid } from './repository/change-identifier.repository.js';
import { findTarget, listUsers, setStatus } from './repository/admin.repository.js';
import { changeStatus } from './service/change-status.service.js';
import { ownProfileRoute } from './routes/own-profile.route.js';
import { publicProfileRoute } from './routes/public-profile.route.js';
import { identifierRoute } from './routes/identifier.route.js';
import { adminRoute } from './routes/admin.route.js';

export interface UsersDeps {
    prisma: PrismaClient;
    authenticate: preHandlerAsyncHookHandler;
    authorize: (permission: string) => preHandlerAsyncHookHandler;
    getRank: GetRank;
}

export const usersModule =
    ({ prisma, authenticate, authorize, getRank }: UsersDeps) =>
        async (app: FastifyInstance) => {
            await app.register(
                ownProfileRoute({
                    getOwnProfile: getOwnProfile(prisma),
                    updateOwnProfile: updateOwnProfile(prisma),
                    authenticate,
                }),
            );
            await app.register(publicProfileRoute(getPublicProfile(prisma)));
            await app.register(
                identifierRoute({ changeUsername: changeUsername(prisma), changeUid: changeUid(prisma), authenticate }),
            );
            await app.register(
                adminRoute({
                    listUsers: listUsers(prisma),
                    changeStatus: changeStatus({ getRank, findTarget: findTarget(prisma), setStatus: setStatus(prisma) }),
                    authenticate,
                    authorize,
                }),
            );
        };