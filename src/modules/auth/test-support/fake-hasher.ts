// src\modules\auth\test-support\fake-hasher.ts

import type { PasswordHasher } from '../contract/password.contract.js';

export const fakeHash = (plain: string) => `hashed:${plain}`;

export const fakeHasher: PasswordHasher = {
    hash: async (plain) => fakeHash(plain),
    verify: async (hash, plain) => hash === fakeHash(plain),
};