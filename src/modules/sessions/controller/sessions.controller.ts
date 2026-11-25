// src\modules\sessions\controller\sessions.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ListSessions, RevokeOtherSessions, RevokeSession } from '../contract/sessions.contract.js';
import { sessionParamSchema } from '../schema/session-param.schema.js';

export const listSessionsController =
    (listSessions: ListSessions) => async (req: FastifyRequest, reply: FastifyReply) =>
        reply.header('cache-control', 'no-store').send(await listSessions(req.user.sub, req.user.sid));

export const revokeSessionController =
    (revokeSession: RevokeSession) => async (req: FastifyRequest, reply: FastifyReply) => {
        const params = sessionParamSchema.safeParse(req.params);
        if (!params.success || !(await revokeSession(req.user.sub, params.data.id))) {
            return reply.code(404).send({ error: 'No encontrado' });
        }
        return reply.code(204).send();
    };

export const revokeOtherSessionsController =
    (revokeOthers: RevokeOtherSessions) => async (req: FastifyRequest, reply: FastifyReply) => {
        if (!req.user.sid) return reply.code(400).send({ error: 'Vuelve a iniciar sesión' }); // token anterior al sid
        return reply.send({ closed: await revokeOthers(req.user.sub, req.user.sid) });
    };