// src\modules\users\controller\admin.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';
import type { ChangeStatus, ListUsers } from '../contract/admin.contract.js';
import { changeStatusSchema, listUsersQuerySchema } from '../schema/admin.schema.js';
import { usernameParamSchema } from '../schema/username-param.schema.js';

const issues = (error: z.ZodError) => error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));

export const listUsersController =
    (listUsers: ListUsers) => async (req: FastifyRequest, reply: FastifyReply) => {
        const query = listUsersQuerySchema.safeParse(req.query);
        if (!query.success) return reply.code(400).send({ error: 'Datos inválidos', issues: issues(query.error) });
        return reply.header('cache-control', 'no-store').send(await listUsers(query.data));
    };

export const changeStatusController =
    (changeStatus: ChangeStatus) => async (req: FastifyRequest, reply: FastifyReply) => {
        const params = usernameParamSchema.safeParse(req.params);
        if (!params.success) return reply.code(404).send({ error: 'Usuario no encontrado' });

        const body = changeStatusSchema.safeParse(req.body);
        if (!body.success) return reply.code(400).send({ error: 'Datos inválidos', issues: issues(body.error) });

        const result = await changeStatus(req.user.sub, params.data.username, body.data.status);
        if (result === 'not-found') return reply.code(404).send({ error: 'Usuario no encontrado' });
        if (result === 'rank') {
            return reply.code(403).send({ error: 'No puedes gestionar a un usuario de tu mismo rango o superior' });
        }
        return reply.code(204).send();
    };