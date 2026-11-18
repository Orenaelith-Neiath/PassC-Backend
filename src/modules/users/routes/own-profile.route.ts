// src\modules\users\routes\own-profile.route.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { GetOwnProfile, UpdateOwnProfile } from '../contract/profile.contract.js';
import { getOwnProfileController } from '../controller/get-own-profile.controller.js';
import { updateOwnProfileController } from '../controller/update-own-profile.controller.js';

interface Deps {
    getOwnProfile: GetOwnProfile;
    updateOwnProfile: UpdateOwnProfile;
    authenticate: preHandlerAsyncHookHandler;
}

export const ownProfileRoute =
    ({ getOwnProfile, updateOwnProfile, authenticate }: Deps) =>
        async (app: FastifyInstance) => {
            app.get('/me', { preHandler: authenticate }, getOwnProfileController(getOwnProfile));
            app.patch(
                '/me',
                { preHandler: authenticate, bodyLimit: 4096, config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
                updateOwnProfileController(updateOwnProfile),
            );
        };