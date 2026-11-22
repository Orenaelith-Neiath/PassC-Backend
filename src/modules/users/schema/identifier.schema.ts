// src\modules\users\schema\identifier.schema.ts

import { z } from 'zod';

const RESERVED = new Set([
    'me', 'admin', 'administrator', 'owner', 'root', 'system', 'support', 'staff', 'mod', 'moderator',
    'api', 'auth', 'users', 'user', 'settings', 'login', 'logout', 'register', 'health',
    'null', 'undefined', 'neiath', 'passc',
]);
const notReserved = (v: string) => !RESERVED.has(v.toLowerCase());

export const changeUsernameSchema = z.strictObject({
    username: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9_]{3,30}$/, 'Solo minúsculas, números y guion bajo (3 a 30 caracteres)')
        .refine(notReserved, 'Nombre reservado'),
});

export const changeUidSchema = z.strictObject({
    uid: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9]{4,16}$/, 'Solo mayúsculas y números (4 a 16 caracteres)')
        .refine(notReserved, 'Nombre reservado'),
});