// src\app.ts

import Fastify from 'fastify';

import { authModule, createAuthRepositories } from './modules/auth/index.js';
import { usersModule } from './modules/users/index.js';
import { rolesModule, hasPermission, userRank } from './modules/roles/index.js';
import { sessionsModule, isSessionActive } from './modules/sessions/index.js';
import type { Env } from './plugins/env.js';
import { registerPlugins, loggerOptions, trustedProxies, passwordHasher, createAuthorize, createAuthenticate, publicJwks } from './plugins/plugins.js';
import { jwksModule } from './modules/jwks/index.js';



const SCOPE = 'passc';

export async function buildApp(config: Env) {
    const app = Fastify({ logger: loggerOptions(config.LOG_PRETTY), trustProxy: trustedProxies(config.TRUST_PROXY) });
    app.removeContentTypeParser('text/plain');
    await registerPlugins(app, config);
    const authenticate = createAuthenticate(isSessionActive(app.prisma));
    const authorize = createAuthorize(hasPermission(app.prisma), SCOPE);


    await app.register(
        authModule({
            repositories: createAuthRepositories(app.prisma),
            hasher: passwordHasher,
            signAccessToken: (userId, sessionId) => app.jwt.sign({ sub: userId, sid: sessionId }),
            refreshTokenDays: config.REFRESH_TOKEN_EXPIRES_IN_DAYS,
            reuseGraceSeconds: config.REFRESH_REUSE_GRACE_SECONDS,
            cookieSecure: config.COOKIE_SECURE,
            authenticate: authenticate,
        }),
        { prefix: '/auth' },
    );

    await app.register(
        usersModule({
            prisma: app.prisma,
            authenticate: authenticate,
            authorize,
            getRank: userRank(app.prisma, SCOPE),
        }),
        { prefix: '/users' },
    );

    await app.register(
        rolesModule({ prisma: app.prisma, authenticate: authenticate, authorize }),
        { prefix: '/roles' },
    );

    await app.register(sessionsModule({ prisma: app.prisma, authenticate: authenticate }), { prefix: '/sessions' });
    await app.register(jwksModule({ jwks: publicJwks(config.JWT_PRIVATE_KEY) }), { prefix: '/.well-known' });

    return app;
}