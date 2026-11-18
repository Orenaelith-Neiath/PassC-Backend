// src\app.ts

import Fastify from 'fastify';
import { registerPlugins, loggerOptions, passwordHasher } from './plugins/plugins.js';
import { authModule } from './modules/auth/index.js';
import type { Env } from './plugins/env.js';

export async function buildApp(config: Env) {
    const app = Fastify({ logger: loggerOptions(config.LOG_PRETTY), trustProxy: config.TRUST_PROXY });
    await registerPlugins(app, config);
    await app.register(authModule({ prisma: app.prisma, hasher: passwordHasher }), { prefix: '/auth' });
    return app;
}