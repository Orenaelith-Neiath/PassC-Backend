// src\modules\auth\controller\logout.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { LogoutSession } from '../contract/logout.contract.js';
import { clearRefreshCookie, readRefreshToken } from './token-delivery.js';

export const logoutController =
    (logoutSession: LogoutSession) => async (req: FastifyRequest, reply: FastifyReply) => {
        const token = readRefreshToken(req);
        if (token) await logoutSession(token);
        clearRefreshCookie(reply);
        return reply.code(204).send();
    };