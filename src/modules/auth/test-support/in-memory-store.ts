// src\modules\auth\test-support\in-memory-store.ts

import { createHash } from 'node:crypto';
import type { CreateSession, FindCredentials, NewSession } from '../contract/login.contract.js';
import type { RevokeSession } from '../contract/logout.contract.js';
import type { GetCurrentUser } from '../contract/me.contract.js';
import type { FindPasswordHash, UpdatePassword } from '../contract/password-change.contract.js';
import type {
    FindSession,
    RevokeFamily,
    RevokeReason,
    RotateSession,
    StoredSession,
} from '../contract/refresh.contract.js';
import type { CreateUser } from '../contract/register.contract.js';
import type { AuthRepositories } from '../contract/repositories.contract.js';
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
    familyId: string;
    revokedAt: Date | null;
    revokedReason: RevokeReason | null;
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
        overrides: Partial<
            Pick<FakeSession, 'familyId' | 'expiresAt' | 'revokedAt' | 'revokedReason' | 'ip' | 'userAgent'>
        > = {},
    ): string => {
        const id = `session-${++sessionSeq}`;
        sessions.set(id, {
            id,
            userId,
            familyId: `family-${id}`,
            refreshTokenHash: sha256(token),
            expiresAt: new Date(Date.now() + 7 * DAY_MS),
            revokedAt: null,
            revokedReason: null,
            ...overrides,
        });
        return id;
    };

    // --- Contratos: mismas firmas y mismas condiciones que los repositories reales ---

    const createUser: CreateUser = async (data) => {
        const all = [...users.values()];
        if (all.some((u) => u.email === data.email)) return { created: false, reason: 'email' };
        if (all.some((u) => u.uid === data.uid || u.username === data.username)) {
            return { created: false, reason: 'identifier' };
        }
        const user = addUser({ ...data, status: 'ACTIVE' }); // igual que el repository real (temporal)
        return { created: true, id: user.id };
    };

    const findCredentials: FindCredentials = async (email) => {
        const user = [...users.values()].find((u) => u.email === email && !u.deletedAt);
        return user
            ? { id: user.id, uid: user.uid, username: user.username, passwordHash: user.passwordHash, status: user.status }
            : null;
    };

    const createSession: CreateSession = async (data) => {
        const id = `session-${++sessionSeq}`;
        // Sin familyId (login) la BD crea una familia nueva
        sessions.set(id, { ...data, id, familyId: data.familyId ?? `family-${id}`, revokedAt: null, revokedReason: null });
        return id;
    };

    const findSession: FindSession = async (refreshTokenHash) => {
        const session = [...sessions.values()].find((s) => s.refreshTokenHash === refreshTokenHash);
        const user = session && users.get(session.userId);
        if (!session || !user) return null;
        return {
            id: session.id,
            userId: session.userId,
            familyId: session.familyId,
            expiresAt: session.expiresAt,
            revokedAt: session.revokedAt,
            revokedReason: session.revokedReason,
            user: { uid: user.uid, username: user.username, status: user.status, deletedAt: user.deletedAt },
        };
    };

    const rotateSession: RotateSession = async (oldSessionId, next, graceMs) => {
        const old = sessions.get(oldSessionId);
        if (!old) return null;
        const now = new Date();
        if (!old.revokedAt) {
            old.revokedAt = now;
            old.revokedReason = 'ROTATED';
        } else {
            // Misma regla que el repository real: solo se acepta si la rotaron hace muy poco (sesión hermana)
            const recent = old.revokedReason === 'ROTATED' && now.getTime() - old.revokedAt.getTime() <= graceMs;
            if (!recent) return null;
        }
        return createSession(next);
    };

    const revokeFamily: RevokeFamily = async (familyId, reason) => {
        for (const s of sessions.values()) {
            if (s.familyId === familyId && !s.revokedAt) {
                s.revokedAt = new Date();
                s.revokedReason = reason;
            }
        }
    };

    const revokeSession: RevokeSession = async (refreshTokenHash) => {
        const target = [...sessions.values()].find((s) => s.refreshTokenHash === refreshTokenHash);
        if (target) await revokeFamily(target.familyId, 'LOGOUT');
    };

    const findCurrentUser: GetCurrentUser = async (userId) => {
        const user = users.get(userId);
        return user && user.status === 'ACTIVE' && !user.deletedAt
            ? { uid: user.uid, username: user.username, email: user.email }
            : null;
    };

    const findPasswordHash: FindPasswordHash = async (userId) => {
        const user = users.get(userId);
        return user && user.status === 'ACTIVE' && !user.deletedAt ? user.passwordHash : null;
    };

    const updatePassword: UpdatePassword = async (userId, passwordHash, keepSessionId) => {
        const user = users.get(userId);
        if (user) user.passwordHash = passwordHash;
        for (const s of sessions.values()) {
            if (s.userId === userId && !s.revokedAt && s.id !== keepSessionId) {
                s.revokedAt = new Date();
                s.revokedReason = 'PASSWORD_CHANGED';
            }
        }
    };

    /** Copia de la consulta de sessions.repository (módulo sessions), para armar el authenticate real en las pruebas. */
    const isSessionActive = async (userId: string, sessionId: string): Promise<boolean> => {
        const session = sessions.get(sessionId);
        const user = users.get(userId);
        return (
            !!session &&
            !!user &&
            session.userId === userId &&
            !session.revokedAt &&
            session.expiresAt.getTime() > Date.now() &&
            user.status === 'ACTIVE' &&
            !user.deletedAt
        );
    };

    const repositories: AuthRepositories = {
        createUser,
        findCredentials,
        createSession,
        findSession,
        rotateSession,
        revokeFamily,
        revokeSession,
        findCurrentUser,
        findPasswordHash,
        updatePassword,
    };

    return {
        addUser,
        seedSession,
        repositories,
        isSessionActive,
        createUser,
        findCredentials,
        createSession,
        findSession,
        rotateSession,
        revokeFamily,
        revokeSession,
        findCurrentUser,
        findPasswordHash,
        updatePassword,
        // Para las aserciones
        get: (id: string) => sessions.get(id),
        all: () => [...sessions.values()],
        activeSessionsOf: (userId: string) => [...sessions.values()].filter((s) => s.userId === userId && !s.revokedAt),
    };
};