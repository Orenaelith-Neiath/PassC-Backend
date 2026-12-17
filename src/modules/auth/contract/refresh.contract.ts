// src\modules\auth\contract\refresh.contract.ts

import type { ClientInfo, LoginSuccess, NewSession } from './login.contract.js';

export type RevokeReason =
    | 'ROTATED'
    | 'LOGOUT'
    | 'PASSWORD_CHANGED'
    | 'REUSE_DETECTED'
    | 'USER_REVOKED'
    | 'ACCOUNT_STATUS';

export interface StoredSession {
    id: string;
    userId: string;
    familyId: string;
    expiresAt: Date;
    revokedAt: Date | null;
    /** null = sesión activa, o cerrada antes de que existiera el motivo. */
    revokedReason: RevokeReason | null;
    user: {
        uid: string;
        username: string;
        status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
        deletedAt: Date | null;
    };
}

export type FindSession = (refreshTokenHash: string) => Promise<StoredSession | null>;

/**
 * Rota en una sola transacción: revoca la vieja (ROTATED) y crea la nueva en su misma familia.
 * Si la vieja ya fue rotada hace menos de graceMs (reintento o dos pestañas a la vez), crea una sesión hermana
 * sin tocar la vieja. Devuelve el id nuevo, o null si la vieja está cerrada por otro motivo o fuera de la ventana.
 */
export type RotateSession = (oldSessionId: string, next: NewSession, graceMs: number) => Promise<string | null>;

/** Cierra todas las sesiones activas de una familia (un dispositivo: su login y sus rotaciones). */
export type RevokeFamily = (familyId: string, reason: RevokeReason) => Promise<void>;

/** null = token inválido, vencido, cerrado o cuenta sin acceso (no se distingue a propósito). */
export type RefreshSession = (refreshToken: string, client: ClientInfo) => Promise<LoginSuccess | null>;