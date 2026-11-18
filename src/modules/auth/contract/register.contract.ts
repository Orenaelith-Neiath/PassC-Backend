// src\modules\auth\contract\register.contract.ts

export interface RegisterInput {
    email: string;
    password: string;
}

export interface NewUser {
    uid: string;
    username: string;
    email: string;
    passwordHash: string;
}

/** Devuelve el id creado, o null si el email ya está registrado. */
export type CreateUserResult =
    | { created: true; id: string }
    | { created: false; reason: 'email' | 'identifier' };

export type CreateUser = (user: NewUser) => Promise<CreateUserResult>;

/** Devuelve el uid y el username públicos, o null si el email ya está registrado. */
export type RegisterUser = (input: RegisterInput) => Promise<{ uid: string; username: string } | null>;