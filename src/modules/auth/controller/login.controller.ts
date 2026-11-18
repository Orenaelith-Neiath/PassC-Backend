// src\modules\auth\controller\login.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { LoginUser } from '../contract/login.contract.js';
import { loginSchema } from '../schema/login.schema.js';

export const loginController =
    (loginUser: LoginUser) => async (req: FastifyRequest, reply: FastifyReply) => {
        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) return reply.code(400).send({ error: 'Datos inválidos' });

        const result = await loginUser(parsed.data, {
            ip: req.ip,
            userAgent: req.headers['user-agent']?.slice(0, 255),
        });
        if (!result) return reply.code(401).send({ error: 'Credenciales inválidas' });

        const { accessToken, refreshToken, refreshExpiresAt, user } = result;
        reply.header('cache-control', 'no-store');

        if (req.headers['x-token-delivery'] === 'body') {
            return reply.send({ accessToken, refreshToken, refreshExpiresAt, user });
        }

        return reply
            .setCookie('refresh_token', refreshToken, {
                httpOnly: true,
                secure: req.protocol === 'https',
                sameSite: 'strict',
                path: '/auth',
                expires: refreshExpiresAt,
            })
            .send({ accessToken, user });
    };