// src\modules\auth\contract\password-change.contract.ts

import type { PasswordHasher } from './password.contract.js';

export interface ChangePasswordInput {
    currentPassword: string;
    newPassword: string;
}

/** null = el usuario no existe o no está activo. */
export type FindPasswordHash = (userId: string) => Promise<string | null>;

/** Guarda el hash nuevo y cierra, en una transacción, todas las sesiones menos la indicada. */
export type UpdatePassword = (userId: string, passwordHash: string, keepSessionId: string) => Promise<void>;

export type ChangePassword = (
    userId: string,
    sessionId: string,
    input: ChangePasswordInput,
) => Promise<'ok' | 'wrong-password' | 'unauthorized'>;

export interface ChangePasswordDeps {
    findPasswordHash: FindPasswordHash;
    updatePassword: UpdatePassword;
    hasher: PasswordHasher;
}