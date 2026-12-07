// src\modules\jwks\routes\jwks.route.ts

import type { FastifyInstance } from 'fastify';
import type { JwkSet } from '../contract/jwks.contract.js';
import { getJwksController } from '../controller/jwks.controller.js';

interface Deps {
    jwks: JwkSet;
}

export const jwksRoute =
    ({ jwks }: Deps) =>
        async (app: FastifyInstance) => {
            const limit = { rateLimit: { max: 120, timeWindow: '1 minute' } };
            app.get('/jwks.json', { config: limit }, getJwksController(jwks));
        };