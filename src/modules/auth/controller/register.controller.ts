// src\modules\auth\controller\register.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { RegisterUser } from '../contract/register.contract.js';
import { registerSchema } from '../schema/register.schema.js';

export const registerController =
    (registerUser: RegisterUser) =>
        async (req: FastifyRequest, reply: FastifyReply) => {
            const parsed = registerSchema.safeParse(req.body);
            if (!parsed.success) {
                return reply.code(400).send({
                    error: 'Datos inválidos',
                    issues: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
                });
            }

            const user = await registerUser(parsed.data);
            if (!user) return reply.code(409).send({ error: 'El email ya está registrado' });

            return reply.code(201).send(user);
        };