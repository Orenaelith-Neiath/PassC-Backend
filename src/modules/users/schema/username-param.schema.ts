// src\modules\users\schema\username-param.schema.ts

import { z } from 'zod';

export const usernameParamSchema = z.object({
    username: z.string().toLowerCase().regex(/^[a-z0-9_]{1,32}$/),
});