// src\modules\users\controller\get-own-profile.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { GetOwnProfile } from '../contract/profile.contract.js';

export const getOwnProfileController =
  (getOwnProfile: GetOwnProfile) => async (req: FastifyRequest, reply: FastifyReply) => {
    const profile = await getOwnProfile(req.user.sub);
    if (!profile) return reply.code(401).send({ error: 'No autorizado' });
    return reply.header('cache-control', 'no-store').send(profile);
  };