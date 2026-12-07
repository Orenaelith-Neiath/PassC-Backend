// src\modules\sessions\contract\sessions.contract.ts

export interface SessionInfo {
    id: string;
    current: boolean;
    ip: string | null;
    userAgent: string | null;
    createdAt: Date;
    expiresAt: Date;
}

export type ListSessions = (userId: string, currentSessionId: string) => Promise<SessionInfo[]>;

/** false = la sesión no existe, ya estaba cerrada o no es del usuario. */
export type RevokeSession = (userId: string, sessionId: string) => Promise<boolean>;

/** Devuelve cuántas sesiones cerró. */
export type RevokeOtherSessions = (userId: string, currentSessionId: string) => Promise<number>;

/** true = la sesión existe, no está revocada ni vencida y su usuario sigue activo. */
export type IsSessionActive = (userId: string, sessionId: string) => Promise<boolean>;