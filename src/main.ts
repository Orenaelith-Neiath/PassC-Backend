// src\main.ts

import { buildApp } from './app.js';
import { loadEnv } from './plugins/env.js';

const config = loadEnv();
const app = await buildApp(config);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
        void app.close().then(() => process.exit(0), () => process.exit(1));
    });
}

await app.listen({ host: config.HOST, port: config.PORT });