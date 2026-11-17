// src\plugins\logger.ts

import type { FastifyServerOptions } from 'fastify';

export function loggerOptions(pretty: boolean): FastifyServerOptions['logger'] {
    return {
        redact: {
            paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'res.headers["set-cookie"]',
                '*.password',
                '*.token',
            ],
            censor: '[redacted]',
        },
        ...(pretty && {
            transport: {
                target: 'pino-pretty',
                options: { translateTime: 'SYS:HH:MM:ss', ignore: 'pid,hostname' },
            },
        }),
    };
}