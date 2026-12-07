// src\modules\jwks\index.ts

import type { FastifyInstance } from 'fastify';
import type { JwkSet } from './contract/jwks.contract.js';
import { jwksRoute } from './routes/jwks.route.js';

export interface JwksDeps {
    jwks: JwkSet;
}

export const jwksModule =
    ({ jwks }: JwksDeps) =>
        async (app: FastifyInstance) => {
            await app.register(jwksRoute({ jwks }));
        };