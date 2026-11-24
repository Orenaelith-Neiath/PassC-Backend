// src\modules\roles\schema\create-role.schema.ts

import { z } from 'zod';
import type { CreateRoleInput } from '../contract/roles.contract.js';

export const nameField = z
    .string()
    .trim()
    .regex(/^[\p{L}\p{N}_ -]{2,32}$/u, 'Nombre inválido (2 a 32 caracteres)')
    .refine((v) => v.toUpperCase() !== 'OWNER', 'Nombre reservado');

export const positionField = z.number().int().min(1).max(999);

export const permissionsField = z
    .array(z.string().regex(/^[a-z0-9:_-]{1,64}$/))
    .max(50)
    .transform((a) => [...new Set(a)]);

export const createRoleSchema = z.strictObject({
    name: nameField,
    position: positionField,
    permissions: permissionsField.default([]),
}) satisfies z.ZodType<CreateRoleInput>;