// src\modules\auth\service\logout.service.test.ts

import { describe, expect, it, vi } from 'vitest';
import { NOW, useFrozenTime } from '../test-support/helpers.js';
import { createInMemoryStore, sha256 } from '../test-support/in-memory-store.js';
import { logoutSession } from './logout.service.js';

const setup = () => {
    const store = createInMemoryStore();
    const revokeSession = vi.fn(store.revokeSession);
    const logout = logoutSession({ revokeSession });
    return { store, revokeSession, logout };
};

describe('logoutSession', () => {
    useFrozenTime();

    it('revoca solo la sesión del token recibido, aunque el usuario tenga otras', async () => {
        const { store, logout } = setup();
        const user = store.addUser();
        const pcId = store.seedSession(user.id, 'token-pc');
        const movilId = store.seedSession(user.id, 'token-movil');

        await logout('token-pc');

        expect(store.get(pcId)?.revokedAt).toEqual(NOW);
        expect(store.get(movilId)?.revokedAt).toBeNull();
    });

    it('pasa al repository el sha256 del token, nunca el token en claro', async () => {
        const { revokeSession, logout } = setup();

        await logout('token-pc');

        expect(revokeSession).toHaveBeenCalledOnce();
        expect(revokeSession).toHaveBeenCalledWith(sha256('token-pc'));
    });

    it('con un token desconocido no falla ni revoca nada', async () => {
        const { store, logout } = setup();
        const user = store.addUser();
        store.seedSession(user.id, 'token-real');

        await expect(logout('token-inventado')).resolves.toBeUndefined();

        expect(store.activeSessionsOf(user.id)).toHaveLength(1);
    });

    it('repetir el logout es inocuo y no cambia la fecha de revocación', async () => {
        const { store, logout } = setup();
        const user = store.addUser();
        const id = store.seedSession(user.id, 'token-pc');
        await logout('token-pc');

        vi.setSystemTime(new Date(NOW.getTime() + 60_000));
        await logout('token-pc');

        expect(store.get(id)?.revokedAt).toEqual(NOW);
    });
});