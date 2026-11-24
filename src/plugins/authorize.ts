// src\plugins\authorize.ts

import type { preHandlerAsyncHookHandler } from 'fastify';

type HasPermission = (userId: string, scope: string, permission: string) => Promise<boolean>;

export const createAuthorize =
    (hasPermission: HasPermission, scope: string) =>
        (permission: string): preHandlerAsyncHookHandler =>
            async (req, reply) => {
                if (!(await hasPermission(req.user.sub, scope, permission))) {
                    return reply.code(403).send({ error: 'Sin permiso' });
                }
            };