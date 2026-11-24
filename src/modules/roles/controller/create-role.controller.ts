// src\modules\roles\controller\create-role.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { CreateRole } from '../contract/roles.contract.js';
import { createRoleSchema } from '../schema/create-role.schema.js';

const errors = {
    rank: [403, 'El rol debe tener un rango menor al tuyo'],
    permissions: [403, 'No puedes otorgar permisos que no tienes'],
    'unknown-permission': [400, 'Permiso desconocido'],
    'name-taken': [409, 'Ya existe un rol con ese nombre'],
} as const;

export const createRoleController =
    (createRole: CreateRole) => async (req: FastifyRequest, reply: FastifyReply) => {
        const parsed = createRoleSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Datos inválidos',
                issues: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
            });
        }

        const result = await createRole(req.user.sub, parsed.data);
        if (!result.created) {
            const [status, error] = errors[result.reason];
            return reply.code(status).send({ error });
        }
        return reply.code(201).send(result.role);
    };