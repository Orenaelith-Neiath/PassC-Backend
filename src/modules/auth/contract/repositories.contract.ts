// src\modules\auth\contract\repositories.contract.ts

import type { CreateSession, FindCredentials } from './login.contract.js';
import type { RevokeSession } from './logout.contract.js';
import type { GetCurrentUser } from './me.contract.js';
import type { FindPasswordHash, UpdatePassword } from './password-change.contract.js';
import type { FindSession, RevokeUserSessions, RotateSession } from './refresh.contract.js';
import type { CreateUser } from './register.contract.js';

/** Todo lo que el módulo auth necesita de la persistencia. Prisma es un detalle de quien lo construye. */
export interface AuthRepositories {
    createUser: CreateUser;
    findCredentials: FindCredentials;
    createSession: CreateSession;
    findSession: FindSession;
    rotateSession: RotateSession;
    revokeUserSessions: RevokeUserSessions;
    revokeSession: RevokeSession;
    findCurrentUser: GetCurrentUser;
    findPasswordHash: FindPasswordHash;
    updatePassword: UpdatePassword;
}