// src\modules\auth\routes\logout.route.ts

import type { FastifyInstance } from 'fastify';
import type { LogoutSession } from '../contract/logout.contract.js';
import { logoutController } from '../controller/logout.controller.js';

export const logoutRoute = (logoutSession: LogoutSession) => async (app: FastifyInstance) => {
    app.post(
        '/logout',
        { bodyLimit: 1024, config: { rateLimit: { max: 20, timeWindow: '1 minute' } } },
        logoutController(logoutSession),
    );
};