// src\modules\users\routes\public-profile.route.ts

import type { FastifyInstance } from 'fastify';
import type { GetPublicProfile } from '../contract/public-profile.contract.js';
import { getPublicProfileController } from '../controller/get-public-profile.controller.js';

export const publicProfileRoute = (getPublicProfile: GetPublicProfile) => async (app: FastifyInstance) => {
    app.get(
        '/by-username/:username',
        { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } },
        getPublicProfileController(getPublicProfile),
    );
};