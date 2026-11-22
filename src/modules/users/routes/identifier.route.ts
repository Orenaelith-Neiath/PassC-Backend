// src\modules\users\routes\identifier.route.ts

import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import type { ChangeIdentifier } from '../contract/identifier.contract.js';
import { changeIdentifierController } from '../controller/change-identifier.controller.js';
import { changeUidSchema, changeUsernameSchema } from '../schema/identifier.schema.js';

interface Deps {
    changeUsername: ChangeIdentifier;
    changeUid: ChangeIdentifier;
    authenticate: preHandlerAsyncHookHandler;
}

export const identifierRoute =
    ({ changeUsername, changeUid, authenticate }: Deps) =>
        async (app: FastifyInstance) => {
            const opts = { preHandler: authenticate, bodyLimit: 512, config: { rateLimit: { max: 10, timeWindow: '1 hour' } } };
            app.put('/me/username', opts, changeIdentifierController('username', changeUsernameSchema, changeUsername));
            app.put('/me/uid', opts, changeIdentifierController('uid', changeUidSchema, changeUid));
        };