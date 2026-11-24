// src\modules\roles\schema\membership-param.schema.ts

import { z } from 'zod';

export const membershipParamSchema = z.object({
    roleId: z.string().regex(/^[a-z0-9]{24}$/),
    username: z.string().toLowerCase().regex(/^[a-z0-9_]{1,32}$/),
});