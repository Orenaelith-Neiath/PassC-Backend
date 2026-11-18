// src\plugins\under-pressure.ts

import { totalmem } from 'node:os';
import fp from 'fastify-plugin';
import underPressure from '@fastify/under-pressure';

export default fp(
    async (app) => {
        await app.register(underPressure, {
            maxEventLoopDelay: 1000,
            maxEventLoopUtilization: 0.98,
            maxRssBytes: Math.floor(totalmem() * 0.75),
            retryAfter: 10,
            exposeStatusRoute: { url: '/health', routeOpts: { logLevel: 'silent' } },
        });
    },
    { name: 'under-pressure' },
);