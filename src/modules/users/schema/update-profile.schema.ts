// src\modules\users\schema\update-profile.schema.ts

import { z } from 'zod';
import type { ProfileUpdate } from '../contract/profile.contract.js';

const line = (max: number) => z.string().trim().min(1).max(max).regex(/^\P{Cc}+$/u);

export const updateProfileSchema = z
    .strictObject({
        realName: line(100).nullable().optional(),
        alias: line(50).nullable().optional(),
        birthDate: z.iso
            .date()
            .transform((v) => new Date(v))
            .refine((d) => d >= new Date('1900-01-01') && d <= new Date(), 'Fecha fuera de rango')
            .nullable()
            .optional(),
        gender: z.enum(['MALE', 'FEMALE', 'NA']).nullable().optional(),
        description: z.string().trim().min(1).max(500).regex(/^[\P{Cc}\n\r]+$/u).nullable().optional(),
    })
    .refine((v) => Object.keys(v).length > 0, 'Sin cambios') satisfies z.ZodType<ProfileUpdate>;