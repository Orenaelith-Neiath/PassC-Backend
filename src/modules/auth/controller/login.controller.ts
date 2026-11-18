// src\modules\auth\controller\login.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { LoginUser } from '../contract/login.contract.js';
import { loginSchema } from '../schema/login.schema.js';
import { clientInfo, sendTokens } from './token-delivery.js';

export const loginController =
    (loginUser: LoginUser, cookieSecure: boolean) => async (req: FastifyRequest, reply: FastifyReply) => {
        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) return reply.code(400).send({ error: 'Datos inválidos' });

        const result = await loginUser(parsed.data, clientInfo(req));
        if (!result) return reply.code(401).send({ error: 'Credenciales inválidas' });

        return sendTokens(req, reply, result, cookieSecure);
    };