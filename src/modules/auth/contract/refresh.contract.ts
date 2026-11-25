// src\modules\auth\contract\refresh.contract.ts

import type { ClientInfo, LoginSuccess, NewSession } from './login.contract.js';

export interface StoredSession {
    id: string;
    userId: string;
    expiresAt: Date;
    revokedAt: Date | null;
    user: {
        uid: string;
        username: string;
        status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
        deletedAt: Date | null;
    };
}

export type FindSession = (refreshTokenHash: string) => Promise<StoredSession | null>;

/** Revoca la sesión vieja y crea la nueva en una sola transacción. Devuelve el id nuevo, o null si la vieja ya estaba revocada. */
export type RotateSession = (oldSessionId: string, next: NewSession) => Promise<string | null>;

export type RevokeUserSessions = (userId: string) => Promise<void>;

/** null = token inválido, vencido, revocado o cuenta sin acceso (no se distingue a propósito). */
export type RefreshSession = (refreshToken: string, client: ClientInfo) => Promise<LoginSuccess | null>;