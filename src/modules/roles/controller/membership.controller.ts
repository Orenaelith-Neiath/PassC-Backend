// src\modules\roles\controller\membership.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ChangeMembership } from '../contract/roles.contract.js';
import { membershipParamSchema } from '../schema/membership-param.schema.js';

const errors = {
    'role-not-found': [404, 'Rol no encontrado'],
    'user-not-found': [404, 'Usuario no encontrado'],
    rank: [403, 'El rol está por encima de tu rango'],
    'user-rank': [403, 'No puedes gestionar a un usuario de tu mismo rango o superior'],
} as const;

export const membershipController =
    (change: ChangeMembership) => async (req: FastifyRequest, reply: FastifyReply) => {
        const parsed = membershipParamSchema.safeParse(req.params);
        if (!parsed.success) return reply.code(404).send({ error: 'No encontrado' });

        const result = await change(req.user.sub, parsed.data.roleId, parsed.data.username);
        if (result !== 'ok') {
            const [status, error] = errors[result];
            return reply.code(status).send({ error });
        }
        return reply.code(204).send();
    };