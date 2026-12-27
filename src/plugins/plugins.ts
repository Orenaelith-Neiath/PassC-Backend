// src\plugins\plugins.ts

import type { FastifyInstance } from 'fastify';
import env, { type Env } from './env.js';
import database from './database.js';
import rateLimit from './rate-limit.js';
import cookie from './cookie.js';
import jwt from './jwt.js';

export { loggerOptions } from './logger.js';
export { trustedProxies } from './trust-proxy.js';
export { passwordHasher } from './argon.js';

import errorHandler from './error-handler.js';

import helmet from './helmet.js';
import cors from './cors.js';
import underPressure from './under-pressure.js';

export { createAuthorize } from './authorize.js';
export { publicJwks } from './jwt-keys.js';
export { createAuthenticate } from './authenticate.js';

export async function registerPlugins(app: FastifyInstance, config: Env) {
    await app.register(env, { config });
    await app.register(errorHandler);
    await app.register(database, { url: config.DATABASE_URL });
    await app.register(rateLimit);
    await app.register(cookie, { secret: config.COOKIE_SECRET });
    await app.register(jwt, {
        privateKey: config.JWT_PRIVATE_KEY,
        expiresIn: config.ACCESS_TOKEN_EXPIRES_IN,
        issuer: config.JWT_ISSUER,
        audience: config.JWT_AUDIENCE,
    });
    await app.register(helmet);
    await app.register(cors, { origins: config.CORS_ORIGINS });
    await app.register(underPressure);
}