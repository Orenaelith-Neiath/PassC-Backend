// src\modules\auth\controller\change-password.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ChangePassword } from '../contract/password-change.contract.js';
import { changePasswordSchema } from '../schema/change-password.schema.js';

export const changePasswordController =
    (changePassword: ChangePassword) => async (req: FastifyRequest, reply: FastifyReply) => {
        if (!req.user.sid) return reply.code(400).send({ error: 'Vuelve a iniciar sesión' }); // token anterior al sid

        const parsed = changePasswordSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Datos inválidos',
                issues: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
            });
        }

        const result = await changePassword(req.user.sub, req.user.sid, parsed.data);
        if (result === 'unauthorized') return reply.code(401).send({ error: 'No autorizado' });
        if (result === 'wrong-password') return reply.code(403).send({ error: 'Contraseña actual incorrecta' });
        return reply.code(204).send();
    };