// src\app.ts

import Fastify from 'fastify';
import { registerPlugins, loggerOptions } from './plugins/plugins.js';
import type { Env } from './plugins/env.js';

export async function buildApp(config: Env) {
    const app = Fastify({ logger: loggerOptions(config.LOG_PRETTY), trustProxy: config.TRUST_PROXY });
    await registerPlugins(app, config);
    return app;
}