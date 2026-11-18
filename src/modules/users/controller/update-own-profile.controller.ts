// src\modules\users\controller\update-own-profile.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { UpdateOwnProfile } from '../contract/profile.contract.js';
import { updateProfileSchema } from '../schema/update-profile.schema.js';

export const updateOwnProfileController =
    (updateOwnProfile: UpdateOwnProfile) => async (req: FastifyRequest, reply: FastifyReply) => {
        const parsed = updateProfileSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.code(400).send({
                error: 'Datos inválidos',
                issues: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
            });
        }

        const updated = await updateOwnProfile(req.user.sub, parsed.data);
        if (!updated) return reply.code(401).send({ error: 'No autorizado' });
        return reply.code(204).send();
    };