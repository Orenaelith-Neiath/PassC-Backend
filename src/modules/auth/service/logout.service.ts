// src\modules\auth\service\logout.service.ts

import type { LogoutSession, RevokeSession } from '../contract/logout.contract.js';
import { hashToken } from './token-hash.js';

export const logoutSession =
    ({ revokeSession }: { revokeSession: RevokeSession }): LogoutSession =>
        (refreshToken) =>
            revokeSession(hashToken(refreshToken));