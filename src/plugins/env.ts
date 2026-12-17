// src\plugins\env.ts

import { z } from 'zod';
import fp from 'fastify-plugin';
import { createPrivateKey } from 'node:crypto';

const secret = z.string().min(32);

const ed25519Key = z.string().refine((v) => {
    try {
        return createPrivateKey(Buffer.from(v, 'base64')).asymmetricKeyType === 'ed25519';
    } catch {
        return false;
    }
}, 'JWT_PRIVATE_KEY debe ser una clave privada Ed25519 (PEM en base64)');

const schema = z
    .object({
        PORT: z.coerce.number().int().min(1).max(65535).default(3000),
        HOST: z.string().default('127.0.0.1'),
        TRUST_PROXY: z.stringbool().default(false),
        METRICS_ENABLED: z.stringbool().default(false),
        DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
        CORS_ORIGINS: z
            .string()
            .transform((v) => v.split(',').map((o) => o.trim()))
            .pipe(z.array(z.url({ protocol: /^https?$/ })).min(1)),
        COOKIE_SECRET: secret,
        JWT_PRIVATE_KEY: ed25519Key,
        JWT_ISSUER: z.string().min(1),
        JWT_AUDIENCE: z.string().min(1),
        ACCESS_TOKEN_EXPIRES_IN: z.string().regex(/^\d+[smhd]$/),
        REFRESH_TOKEN_EXPIRES_IN_DAYS: z.coerce.number().int().min(1).max(365),
        REFRESH_REUSE_GRACE_SECONDS: z.coerce.number().int().min(0).max(120).default(10),
        LOG_PRETTY: z.stringbool().default(false),
        COOKIE_SECURE: z.stringbool().default(true),
    })

export type Env = z.infer<typeof schema>;
type PublicEnv = Omit<Env, 'DATABASE_URL' | 'COOKIE_SECRET' | 'JWT_PRIVATE_KEY'>;

declare module 'fastify' {
    interface FastifyInstance {
        config: Readonly<PublicEnv>;
    }
}

export function loadEnv(): Env {
    const result = schema.safeParse(process.env);
    if (!result.success) throw new Error(z.prettifyError(result.error));
    return result.data;
}

export default fp<{ config: Env }>(
    async (app, { config }) => {
        const { DATABASE_URL, COOKIE_SECRET, JWT_PRIVATE_KEY, ...pub } = config;
        app.decorate('config', Object.freeze(pub));
    },
    { name: 'env' },
);