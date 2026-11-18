// src\modules\auth\routes\login.route.ts

import type { FastifyInstance } from 'fastify';
import type { LoginUser } from '../contract/login.contract.js';
import { loginController } from '../controller/login.controller.js';

export const loginRoute = (loginUser: LoginUser, cookieSecure: boolean) => async (app: FastifyInstance) => {
    app.post(
        '/login',
        { bodyLimit: 2048, config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } },
        loginController(loginUser, cookieSecure),
    );
};