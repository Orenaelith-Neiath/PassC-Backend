// src\modules\roles\schema\update-role.schema.ts

import { z } from 'zod';
import type { RoleChanges } from '../contract/roles.contract.js';
import { nameField, permissionsField, positionField } from './create-role.schema.js';

export const roleParamSchema = z.object({ roleId: z.string().regex(/^[a-z0-9]{24}$/) });

export const updateRoleSchema = z
    .strictObject({
        name: nameField.optional(),
        position: positionField.optional(),
        permissions: permissionsField.optional(),
    })
    .refine((v) => Object.keys(v).length > 0, 'Sin cambios') satisfies z.ZodType<RoleChanges>;