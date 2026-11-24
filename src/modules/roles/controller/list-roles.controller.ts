// src\modules\roles\controller\list-roles.controller.ts

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ListRoles } from '../contract/roles.contract.js';

export const listRolesController = (listRoles: ListRoles) => async (_req: FastifyRequest, reply: FastifyReply) =>
    reply.header('cache-control', 'no-store').send(await listRoles());