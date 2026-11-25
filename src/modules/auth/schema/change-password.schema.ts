// src\modules\auth\schema\change-password.schema.ts

import { z } from 'zod';
import type { ChangePasswordInput } from '../contract/password-change.contract.js';

export const changePasswordSchema = z
    .strictObject({
        currentPassword: z.string().min(1).max(128),
        newPassword: z.string().min(12).max(128),
    })
    .refine((v) => v.currentPassword !== v.newPassword, {
        path: ['newPassword'],
        message: 'Debe ser distinta de la actual',
    }) satisfies z.ZodType<ChangePasswordInput>;