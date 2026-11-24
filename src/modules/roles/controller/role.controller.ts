// src\modules\roles\controller\role.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { DeleteRole, UpdateRole } from '../contract/roles.contract.js';
import { roleParamSchema, updateRoleSchema } from '../schema/update-role.schema.js';

const errors = {
    'not-found': [404, 'Rol no encontrado'],
    rank: [403, 'El rol está por encima de tu rango'],
    permissions: [403, 'No puedes otorgar ni quitar permisos que no tienes'],
    'unknown-permission': [400, 'Permiso desconocido'],
    'name-taken': [409, 'Ya existe un rol con ese nombre'],
} as const;

export const updateRoleController =
    (updateRole: UpdateRole) => async (req: FastifyRequest, reply: FastifyReply) => {
        const params = roleParamSchema.safeParse(req.params);
        if (!params.success) return reply.code(404).send({ error: errors['not-found'][1] });

        const body = updateRoleSchema.safeParse(req.body);
        if (!body.success) {
            return reply.code(400).send({
                error: 'Datos inválidos',
                issues: body.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
            });
        }

        const result = await updateRole(req.user.sub, params.data.roleId, body.data);
        if (!result.updated) {
            const [status, error] = errors[result.reason];
            return reply.code(status).send({ error });
        }
        return reply.send(result.role);
    };

export const deleteRoleController =
    (deleteRole: DeleteRole) => async (req: FastifyRequest, reply: FastifyReply) => {
        const params = roleParamSchema.safeParse(req.params);
        if (!params.success) return reply.code(404).send({ error: errors['not-found'][1] });

        const result = await deleteRole(req.user.sub, params.data.roleId);
        if (result !== 'ok') {
            const [status, error] = errors[result];
            return reply.code(status).send({ error });
        }
        return reply.code(204).send();
    };