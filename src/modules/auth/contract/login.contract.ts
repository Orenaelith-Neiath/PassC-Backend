// src\modules\auth\contract\login.contract.ts

export interface LoginInput {
    email: string;
    password: string;
}

export interface Credentials {
    id: string;
    uid: string;
    username: string;
    passwordHash: string;
    status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
}

/** Devuelve las credenciales del usuario, o null si no existe o fue borrado. */
export type FindCredentials = (email: string) => Promise<Credentials | null>;

export interface NewSession {
    userId: string;
    /** Familia = un login en un dispositivo y sus rotaciones. Sin valor, la BD crea una familia nueva (login). */
    familyId?: string;
    refreshTokenHash: string;
    ip?: string;
    userAgent?: string;
    expiresAt: Date;
}

export type CreateSession = (session: NewSession) => Promise<string>; // devuelve el id de la sesión
export type SignAccessToken = (userId: string, sessionId: string) => string;

export interface ClientInfo {
    ip?: string;
    userAgent?: string;
}

export interface LoginSuccess {
    accessToken: string;
    refreshToken: string;
    user: { uid: string; username: string };
    refreshExpiresAt: Date;
}

/** null = credenciales inválidas o cuenta sin acceso (no se distingue a propósito). */
export type LoginUser = (input: LoginInput, client: ClientInfo) => Promise<LoginSuccess | null>;