// src\modules\users\contract\admin.contract.ts

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DISABLED';

export interface UserRow {
    uid: string;
    username: string;
    email: string;
    status: 'PENDING' | AccountStatus;
    createdAt: Date;
}

export interface ListUsersQuery {
    page: number;
    limit: number;
    status?: UserRow['status'];
    q?: string;
}

export interface UserPage {
    items: UserRow[];
    hasMore: boolean;
}

export type ListUsers = (query: ListUsersQuery) => Promise<UserPage>;
export type GetRank = (userId: string) => Promise<number>;
export type FindTarget = (username: string) => Promise<{ id: string } | null>;
export type SetStatus = (userId: string, status: AccountStatus) => Promise<void>;
export type ChangeStatus = (actorId: string, username: string, status: AccountStatus) => Promise<'ok' | 'not-found' | 'rank'>;