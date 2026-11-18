import type { FastifyInstance } from 'fastify';
import env, { type Env } from './env.js';

export { loggerOptions } from './logger.js';

import database from './database.js';

export { passwordHasher } from './argon.js';
import rateLimit from './rate-limit.js';
import jwt from './jwt.js';
import cookie from './cookie.js';

export async function registerPlugins(app: FastifyInstance, config: Env) {
    await app.register(env, { config });
    await app.register(database, { url: config.DATABASE_URL });
    await app.register(rateLimit);
    await app.register(jwt, { secret: config.JWT_SECRET, expiresIn: config.ACCESS_TOKEN_EXPIRES_IN });
    await app.register(cookie, { secret: config.COOKIE_SECRET });
}