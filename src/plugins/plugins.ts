import type { FastifyInstance } from 'fastify';
import env, { type Env } from './env.js';

export { loggerOptions } from './logger.js';

export async function registerPlugins(app: FastifyInstance, config: Env) {
    await app.register(env, { config });
}