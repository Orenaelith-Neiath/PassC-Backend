// src\modules\users\contract\profile.contract.ts

export type Gender = 'MALE' | 'FEMALE' | 'NA';

export interface OwnProfile {
    uid: string;
    username: string;
    realName: string | null;
    alias: string | null;
    birthDate: string | null; // YYYY-MM-DD
    gender: Gender | null;
    description: string | null;
    profileImage: string | null;
}

export interface ProfileUpdate {
    realName?: string | null;
    alias?: string | null;
    birthDate?: Date | null;
    gender?: Gender | null;
    description?: string | null;
}

export type GetOwnProfile = (userId: string) => Promise<OwnProfile | null>;

/** false = el usuario ya no existe o no está activo. */
export type UpdateOwnProfile = (userId: string, changes: ProfileUpdate) => Promise<boolean>;