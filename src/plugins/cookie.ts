// src\plugins\cookie.ts

import fp from 'fastify-plugin';
import cookie from '@fastify/cookie';

export default fp<{ secret: string }>(
    async (app, { secret }) => {
        await app.register(cookie, { secret });
    },
    { name: 'cookie' },
);