// src\modules\users\contract\public-profile.contract.ts

export interface PublicProfile {
    uid: string;
    username: string;
    alias: string | null;
    description: string | null;
    profileImage: string | null;
}

export type GetPublicProfile = (username: string) => Promise<PublicProfile | null>;