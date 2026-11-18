// src\modules\auth\controller\token-delivery.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ClientInfo, LoginSuccess } from '../contract/login.contract.js';
import { refreshSchema } from '../schema/refresh.schema.js';

const COOKIE = 'refresh_token';
const isBodyMode = (req: FastifyRequest) => req.headers['x-token-delivery'] === 'body';

export const clientInfo = (req: FastifyRequest): ClientInfo => ({
    ip: req.ip,
    userAgent: req.headers['user-agent']?.slice(0, 255),
});

export const readRefreshToken = (req: FastifyRequest): string | undefined => {
    if (isBodyMode(req)) {
        const parsed = refreshSchema.safeParse(req.body);
        return parsed.success ? parsed.data.refreshToken : undefined;
    }
    return req.cookies[COOKIE];
};

export const sendTokens = (req: FastifyRequest, reply: FastifyReply, result: LoginSuccess, secure: boolean) => {
    const { accessToken, refreshToken, refreshExpiresAt, user } = result;
    reply.header('cache-control', 'no-store');

    if (isBodyMode(req)) return reply.send({ accessToken, refreshToken, refreshExpiresAt, user });

    return reply
        .setCookie(COOKIE, refreshToken, {
            httpOnly: true,
            secure,
            sameSite: 'strict',
            path: '/auth',
            expires: refreshExpiresAt,
        })
        .send({ accessToken, user });
};

export const clearRefreshCookie = (reply: FastifyReply) => reply.clearCookie(COOKIE, { path: '/auth' });