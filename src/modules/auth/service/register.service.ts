// src\modules\auth\service\register.service.ts

import { createId, init } from '@paralleldrive/cuid2';
import type { CreateUser, RegisterUser } from '../contract/register.contract.js';
import type { PasswordHasher } from '../contract/password.contract.js';

const UID_LENGTH = 8;
const MAX_ATTEMPTS = 5;
const newUid = init({ length: UID_LENGTH });

export const registerUser =
    ({ createUser, hasher }: { createUser: CreateUser; hasher: PasswordHasher }): RegisterUser =>
        async ({ email, password }) => {
            const passwordHash = await hasher.hash(password);

            for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
                const uid = newUid().toUpperCase();
                const username = createId();
                const result = await createUser({ uid, username, email, passwordHash });

                if (result.created) return { uid, username };
                if (result.reason === 'email') return null;
                // reason === 'identifier': uid o username repetido, se reintenta con otros
            }
            throw new Error('No se pudo generar un identificador único');
        };