// src\main.ts

import { buildApp } from './app.js';
import { loadEnv } from './plugins/env.js';

const config = loadEnv();
const app = await buildApp(config);
await app.listen({ host: config.HOST, port: config.PORT });