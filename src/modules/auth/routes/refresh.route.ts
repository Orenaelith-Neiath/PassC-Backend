// src\modules\auth\routes\refresh.route.ts

import type { FastifyInstance } from 'fastify';
import type { RefreshSession } from '../contract/refresh.contract.js';
import { refreshController } from '../controller/refresh.controller.js';

export const refreshRoute = (refreshSession: RefreshSession, cookieSecure: boolean) => async (app: FastifyInstance) => {
    app.post(
        '/refresh',
        { bodyLimit: 1024, config: { rateLimit: { max: 20, timeWindow: '1 minute' } } },
        refreshController(refreshSession, cookieSecure),
    );
};