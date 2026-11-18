// src\modules\auth\routes\me.route.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { GetCurrentUser } from '../contract/me.contract.js';
import { meController } from '../controller/me.controller.js';

export const meRoute =
    (getCurrentUser: GetCurrentUser, authenticate: preHandlerAsyncHookHandler) => async (app: FastifyInstance) => {
        app.get('/me', { preHandler: authenticate }, meController(getCurrentUser));
    };