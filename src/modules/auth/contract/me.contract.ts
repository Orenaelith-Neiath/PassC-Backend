// src\modules\auth\contract\me.contract.ts

export interface CurrentUser {
    uid: string;
    username: string;
    email: string;
}

/** null = el usuario ya no existe o no está activo. */
export type GetCurrentUser = (userId: string) => Promise<CurrentUser | null>;