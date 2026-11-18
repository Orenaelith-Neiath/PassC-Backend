// src\modules\auth\schema\schema.ts

import { z } from 'zod';
import type { RegisterInput } from '../contract/register.contract.js';

export const registerSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    password: z.string().min(12).max(128),
}) satisfies z.ZodType<RegisterInput>;