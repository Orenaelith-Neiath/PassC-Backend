// src\modules\auth\repository\auth.repositories.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { AuthRepositories } from '../contract/repositories.contract.js';
import { createSession } from './create-session.repository.js';
import { createUser } from './create-user.repository.js';
import { findCredentials } from './find-credentials.repository.js';
import { findCurrentUser } from './find-current-user.repository.js';
import { findPasswordHash } from './find-password-hash.repository.js';
import { findSession } from './find-session.repository.js';
import { revokeSession } from './revoke-session.repository.js';
import { revokeUserSessions } from './revoke-user-sessions.repository.js';
import { rotateSession } from './rotate-session.repository.js';
import { updatePassword } from './update-password.repository.js';

/** Único punto del módulo que conoce Prisma: arma todos los repositories sobre un mismo cliente. */
export const createAuthRepositories = (prisma: PrismaClient): AuthRepositories => ({
    createUser: createUser(prisma),
    findCredentials: findCredentials(prisma),
    createSession: createSession(prisma),
    findSession: findSession(prisma),
    rotateSession: rotateSession(prisma),
    revokeUserSessions: revokeUserSessions(prisma),
    revokeSession: revokeSession(prisma),
    findCurrentUser: findCurrentUser(prisma),
    findPasswordHash: findPasswordHash(prisma),
    updatePassword: updatePassword(prisma),
});