// src\modules\users\controller\change-identifier.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';
import type { ChangeIdentifier } from '../contract/identifier.contract.js';

export const changeIdentifierController =
    <K extends 'username' | 'uid'>(key: K, schema: z.ZodType<Record<K, string>>, change: ChangeIdentifier) =>
        async (req: FastifyRequest, reply: FastifyReply) => {
            const parsed = schema.safeParse(req.body);
            if (!parsed.success) {
                return reply.code(400).send({
                    error: 'Datos inválidos',
                    issues: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
                });
            }

            const result = await change(req.user.sub, parsed.data[key]);
            if (result === 'unauthorized') return reply.code(401).send({ error: 'No autorizado' });
            if (result === 'taken') return reply.code(409).send({ error: 'No disponible' });
            return reply.code(204).send();
        };