// src\modules\auth\schema\refresh.schema.ts

import { z } from 'zod';

export const refreshSchema = z.object({ refreshToken: z.string().min(20).max(128) });