// src\modules\auth\contract\logout.contract.ts

export type RevokeSession = (refreshTokenHash: string) => Promise<void>;
export type LogoutSession = (refreshToken: string) => Promise<void>;