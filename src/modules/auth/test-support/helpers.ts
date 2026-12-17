// src\modules\auth\test-support\helpers.ts

import { afterEach, beforeEach, vi } from 'vitest';

export const NOW = new Date('2026-12-08T12:00:00.000Z');
export const DAY_MS = 86_400_000;
export const CLIENT = { ip: '10.0.0.2', userAgent: 'vitest' };

export const fakeAccessToken = (userId: string, sessionId: string) => `at:${userId}:${sessionId}`;

/** Congela solo Date (las promesas siguen normales). Se llama dentro de un describe. */
export const useFrozenTime = () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
    });
    afterEach(() => {
        vi.useRealTimers();
    });
};

/** Avanza el reloj congelado (solo con useFrozenTime activo). */
export const advanceSeconds = (seconds: number) => {
    vi.setSystemTime(new Date(Date.now() + seconds * 1000));
};

export const expectSuccess = <T>(value: T | null): T => {
    if (value === null) throw new Error('se esperaba un resultado y llegó null');
    return value;
};