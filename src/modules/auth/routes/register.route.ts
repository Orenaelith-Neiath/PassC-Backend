// src\modules\auth\routes\register.route.ts

import type { FastifyInstance } from 'fastify';
import type { RegisterUser } from '../contract/register.contract.js';
import { registerController } from '../controller/register.controller.js';

export const registerRoute = (registerUser: RegisterUser) => async (app: FastifyInstance) => {
    app.post(
        '/register',
        { bodyLimit: 2048, config: { rateLimit: { max: 10, timeWindow: '1 hour' } } },
        registerController(registerUser),
    );
};