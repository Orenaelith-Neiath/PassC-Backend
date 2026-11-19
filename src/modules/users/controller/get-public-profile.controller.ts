// src\modules\users\controller\get-public-profile.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { GetPublicProfile } from '../contract/public-profile.contract.js';
import { usernameParamSchema } from '../schema/username-param.schema.js';

export const getPublicProfileController =
    (getPublicProfile: GetPublicProfile) => async (req: FastifyRequest, reply: FastifyReply) => {
        const parsed = usernameParamSchema.safeParse(req.params);
        const profile = parsed.success ? await getPublicProfile(parsed.data.username) : null;
        if (!profile) return reply.code(404).send({ error: 'No encontrado' });
        return reply.send(profile);
    };