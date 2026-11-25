// src\modules\auth\service\change-password.service.ts

import type { ChangePassword, ChangePasswordDeps } from '../contract/password-change.contract.js';

export const changePassword =
    ({ findPasswordHash, updatePassword, hasher }: ChangePasswordDeps): ChangePassword =>
        async (userId, sessionId, { currentPassword, newPassword }) => {
            const hash = await findPasswordHash(userId);
            if (!hash) return 'unauthorized';
            if (!(await hasher.verify(hash, currentPassword))) return 'wrong-password';

            await updatePassword(userId, await hasher.hash(newPassword), sessionId);
            return 'ok';
        };