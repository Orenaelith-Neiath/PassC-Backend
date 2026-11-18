// src\modules\auth\controller\refresh.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { RefreshSession } from '../contract/refresh.contract.js';
import { clearRefreshCookie, clientInfo, readRefreshToken, sendTokens } from './token-delivery.js';

export const refreshController =
    (refreshSession: RefreshSession, cookieSecure: boolean) => async (req: FastifyRequest, reply: FastifyReply) => {
        const token = readRefreshToken(req);
        const result = token ? await refreshSession(token, clientInfo(req)) : null;

        if (!result) {
            clearRefreshCookie(reply);
            return reply.code(401).send({ error: 'Sesión inválida' });
        }
        return sendTokens(req, reply, result, cookieSecure);
    };