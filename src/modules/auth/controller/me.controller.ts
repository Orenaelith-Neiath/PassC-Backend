// src\modules\auth\controller\me.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { GetCurrentUser } from '../contract/me.contract.js';

export const meController =
    (getCurrentUser: GetCurrentUser) => async (req: FastifyRequest, reply: FastifyReply) => {
        const user = await getCurrentUser(req.user.sub);
        if (!user) return reply.code(401).send({ error: 'No autorizado' });
        return reply.header('cache-control', 'no-store').send(user);
    };