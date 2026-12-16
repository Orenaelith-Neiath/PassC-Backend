// src\modules\auth\test-support\in-memory-store.ts

import { createHash } from 'node:crypto';
import type { CreateSession, FindCredentials, NewSession } from '../contract/login.contract.js';
import type { RevokeSession } from '../contract/logout.contract.js';
import type { FindSession, RevokeUserSessions, RotateSession, StoredSession } from '../contract/refresh.contract.js';
import { fakeHash } from './fake-hasher.js';

export interface FakeUser {
    id: string;
    uid: string;
    username: string;
    email: string;
    passwordHash: string;
    status: StoredSession['user']['status'];
    deletedAt: Date | null;
}

export interface FakeSession extends NewSession {
    id: string;
    revokedAt: Date | null;
}

/** Independiente del código bajo prueba: así los tests comprueban el formato que de verdad se guarda (sha256 hex). */
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

const DAY_MS = 86_400_000;

export const createInMemoryStore = () => {
    const users = new Map<string, FakeUser>();
    const sessions = new Map<string, FakeSession>();
    let userSeq = 0;
    let sessionSeq = 0;

    const addUser = (overrides: Partial<FakeUser> = {}): FakeUser => {
        const n = ++userSeq;
        const user: FakeUser = {
            id: `user-${n}`,
            uid: `UID${n}`,
            username: `user${n}`,
            email: `user${n}@neiath.test`,
            passwordHash: fakeHash('password'),
            status: 'ACTIVE',
            deletedAt: null,
            ...overrides,
        };
        users.set(user.id, user);
        return user;
    };

    /** Crea una sesión ya existente a partir del token en claro (guarda su hash, como hace el servicio). */
    const seedSession = (
        userId: string,
        token: string,
        overrides: Partial<Pick<FakeSession, 'expiresAt' | 'revokedAt' | 'ip' | 'userAgent'>> = {},
    ): string => {
        const id = `session-${++sessionSeq}`;
        sessions.set(id, {
            id,
            userId,
            refreshTokenHash: sha256(token),
            expiresAt: new Date(Date.now() + 7 * DAY_MS),
            revokedAt: null,
            ...overrides,
        });
        return id;
    };

    // --- Contratos: mismas firmas que los repositories reales ---

    const findCredentials: FindCredentials = async (email) => {
        const user = [...users.values()].find((u) => u.email === email && !u.deletedAt);
        return user
            ? { id: user.id, uid: user.uid, username: user.username, passwordHash: user.passwordHash, status: user.status }
            : null;
    };

    const createSession: CreateSession = async (data) => {
        const id = `session-${++sessionSeq}`;
        sessions.set(id, { ...data, id, revokedAt: null });
        return id;
    };

    const findSession: FindSession = async (refreshTokenHash) => {
        const session = [...sessions.values()].find((s) => s.refreshTokenHash === refreshTokenHash);
        const user = session && users.get(session.userId);
        if (!session || !user) return null;
        return {
            id: session.id,
            userId: session.userId,
            expiresAt: session.expiresAt,
            revokedAt: session.revokedAt,
            user: { uid: user.uid, username: user.username, status: user.status, deletedAt: user.deletedAt },
        };
    };

    const rotateSession: RotateSession = async (oldSessionId, next) => {
        const old = sessions.get(oldSessionId);
        if (!old || old.revokedAt) return null; // misma condición que el updateMany real (revokedAt: null)
        old.revokedAt = new Date();
        return createSession(next);
    };

    const revokeSession: RevokeSession = async (refreshTokenHash) => {
        for (const s of sessions.values()) {
            if (s.refreshTokenHash === refreshTokenHash && !s.revokedAt) s.revokedAt = new Date();
        }
    };

    const revokeUserSessions: RevokeUserSessions = async (userId) => {
        for (const s of sessions.values()) {
            if (s.userId === userId && !s.revokedAt) s.revokedAt = new Date();
        }
    };

    return {
        addUser,
        seedSession,
        findCredentials,
        createSession,
        findSession,
        rotateSession,
        revokeSession,
        revokeUserSessions,
        // Para las aserciones
        get: (id: string) => sessions.get(id),
        all: () => [...sessions.values()],
        activeSessionsOf: (userId: string) => [...sessions.values()].filter((s) => s.userId === userId && !s.revokedAt),
    };
};