// src\app.ts

import Fastify from 'fastify';

import { authModule } from './modules/auth/index.js';
import { usersModule } from './modules/users/index.js';
import { rolesModule, hasPermission, userRank } from './modules/roles/index.js';
import { sessionsModule } from './modules/sessions/index.js';
import type { Env } from './plugins/env.js';
import { registerPlugins, loggerOptions, passwordHasher, createAuthorize, publicJwks } from './plugins/plugins.js';
import { jwksModule } from './modules/jwks/index.js';

const SCOPE = 'passc';

export async function buildApp(config: Env) {
    const app = Fastify({ logger: loggerOptions(config.LOG_PRETTY), trustProxy: config.TRUST_PROXY });
    app.removeContentTypeParser('text/plain');
    await registerPlugins(app, config);

    const authorize = createAuthorize(hasPermission(app.prisma), SCOPE);

    await app.register(
        authModule({
            prisma: app.prisma,
            hasher: passwordHasher,
            signAccessToken: (userId, sessionId) => app.jwt.sign({ sub: userId, sid: sessionId }),
            refreshTokenDays: config.REFRESH_TOKEN_EXPIRES_IN_DAYS,
            cookieSecure: config.COOKIE_SECURE,
            authenticate: app.authenticate,
        }),
        { prefix: '/auth' },
    );

    await app.register(
        usersModule({
            prisma: app.prisma,
            authenticate: app.authenticate,
            authorize,
            getRank: userRank(app.prisma, SCOPE),
        }),
        { prefix: '/users' },
    );

    await app.register(
        rolesModule({ prisma: app.prisma, authenticate: app.authenticate, authorize }),
        { prefix: '/roles' },
    );

    await app.register(sessionsModule({ prisma: app.prisma, authenticate: app.authenticate }), { prefix: '/sessions' });
    await app.register(jwksModule({ jwks: publicJwks(config.JWT_PRIVATE_KEY) }), { prefix: '/.well-known' });

    return app;
}