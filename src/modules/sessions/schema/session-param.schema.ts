// src\modules\sessions\schema\session-param.schema.ts

import { z } from 'zod';

export const sessionParamSchema = z.object({ id: z.string().regex(/^[a-z0-9]{24}$/) });