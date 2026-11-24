// src\plugins\cors.ts

import fp from 'fastify-plugin';
import cors from '@fastify/cors';

export default fp<{ origins: string[] }>(
    async (app, { origins }) => {
        await app.register(cors, {
            origin: origins,
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
            allowedHeaders: ['content-type', 'authorization'],
            maxAge: 600,
        });
    },
    { name: 'cors' },
);