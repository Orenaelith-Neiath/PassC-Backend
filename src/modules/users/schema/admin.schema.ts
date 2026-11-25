// src\modules\users\schema\admin.schema.ts

import { z } from 'zod';
import type { ListUsersQuery } from '../contract/admin.contract.js';

export const listUsersQuerySchema = z.object({
    page: z.coerce.number().int().min(1).max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'DISABLED']).optional(),
    q: z.string().trim().min(1).max(64).regex(/^[\w@.+-]+$/).optional(),
}) satisfies z.ZodType<ListUsersQuery>;

export const changeStatusSchema = z.strictObject({
    status: z.enum(['ACTIVE', 'SUSPENDED', 'DISABLED']),
});