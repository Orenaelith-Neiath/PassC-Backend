// src\plugins\trust-proxy.test.ts

import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { trustedProxies } from './trust-proxy.js';

const CLIENTE = '203.0.113.50';
const FALSA = '6.6.6.6';

const ipVista = async (behindProxy: boolean, remoteAddress: string, forwardedFor: string) => {
    const app = Fastify({ trustProxy: trustedProxies(behindProxy) });
    app.get('/', async (req) => req.ip);
    const res = await app.inject({ url: '/', remoteAddress, headers: { 'x-forwarded-for': forwardedFor } });
    return res.body;
};

describe('trustedProxies', () => {
    it.each(['127.0.0.1', '::1', '172.18.0.1'])('tras el proxy local %s ignora la IP que inventa el cliente', async (proxy) => {
        expect(await ipVista(true, proxy, `${FALSA}, ${CLIENTE}`)).toBe(CLIENTE);
    });

    it('una conexión directa desde fuera no puede fingir su IP', async () => {
        expect(await ipVista(true, '198.51.100.9', FALSA)).toBe('198.51.100.9');
    });

    it('sin proxy (TRUST_PROXY=false) no lee X-Forwarded-For', async () => {
        expect(await ipVista(false, '127.0.0.1', FALSA)).toBe('127.0.0.1');
    });
});