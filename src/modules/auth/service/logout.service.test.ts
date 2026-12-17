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

    it('cierra la familia del token (login y rotaciones) y deja los otros dispositivos', async () => {
        const { store, logout } = setup();
        const user = store.addUser();
        const pcA = store.seedSession(user.id, 'token-pc-a', { familyId: 'familia-pc' });
        const pcB = store.seedSession(user.id, 'token-pc-b', { familyId: 'familia-pc' }); // hermana
        const movilId = store.seedSession(user.id, 'token-movil', { familyId: 'familia-movil' });

        await logout('token-pc-a');

        expect(store.get(pcA)).toMatchObject({ revokedAt: NOW, revokedReason: 'LOGOUT' });
        expect(store.get(pcB)).toMatchObject({ revokedAt: NOW, revokedReason: 'LOGOUT' });
        expect(store.get(movilId)?.revokedAt).toBeNull();
    });

    it('con un token ya rotado también cierra la cadena activa de ese dispositivo', async () => {
        const { store, logout } = setup();
        const user = store.addUser();
        store.seedSession(user.id, 'token-viejo', {
            familyId: 'familia-pc',
            revokedAt: new Date(NOW.getTime() - 60_000),
            revokedReason: 'ROTATED',
        });
        const activaId = store.seedSession(user.id, 'token-actual', { familyId: 'familia-pc' });

        await logout('token-viejo');

        expect(store.get(activaId)).toMatchObject({ revokedAt: NOW, revokedReason: 'LOGOUT' });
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

    it('repetir el logout es inocuo y no cambia la fecha ni el motivo de revocación', async () => {
        const { store, logout } = setup();
        const user = store.addUser();
        const id = store.seedSession(user.id, 'token-pc');
        await logout('token-pc');

        vi.setSystemTime(new Date(NOW.getTime() + 60_000));
        await logout('token-pc');

        expect(store.get(id)).toMatchObject({ revokedAt: NOW, revokedReason: 'LOGOUT' });
    });
});