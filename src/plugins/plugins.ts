import type { FastifyInstance } from 'fastify';
import env, { type Env } from './env.js';

export { loggerOptions } from './logger.js';

import database from './database.js';

export { passwordHasher } from './argon.js';
import rateLimit from './rate-limit.js';

export async function registerPlugins(app: FastifyInstance, config: Env) {
    await app.register(env, { config });
    await app.register(database, { url: config.DATABASE_URL });
    await app.register(rateLimit);
}