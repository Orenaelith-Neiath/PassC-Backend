// src\modules\auth\routes\password.route.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { ChangePassword } from '../contract/password-change.contract.js';
import { changePasswordController } from '../controller/change-password.controller.js';

export const passwordRoute =
    (changePassword: ChangePassword, authenticate: preHandlerAsyncHookHandler) => async (app: FastifyInstance) => {
        app.put(
            '/password',
            { preHandler: authenticate, bodyLimit: 1024, config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } },
            changePasswordController(changePassword),
        );
    };