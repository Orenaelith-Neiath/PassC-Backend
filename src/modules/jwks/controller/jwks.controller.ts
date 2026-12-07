// src\modules\jwks\controller\jwks.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { JwkSet } from '../contract/jwks.contract.js';

export const getJwksController = (jwks: JwkSet) => async (_req: FastifyRequest, reply: FastifyReply) =>
    reply
        .header('cache-control', 'public, max-age=300')
        .type('application/jwk-set+json; charset=utf-8')
        .send(jwks);