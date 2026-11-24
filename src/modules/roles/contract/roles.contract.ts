// src\modules\roles\contract\roles.contract.ts

export type HasPermission = (userId: string, scope: string, permission: string) => Promise<boolean>;

export interface RoleSummary {
    id: string;
    scope: string;
    name: string;
    position: number;
    permissions: string[];
}

export type ListRoles = () => Promise<RoleSummary[]>;

export interface CreateRoleInput {
    name: string;
    position: number;
    permissions: string[];
}

export interface Access {
    top: number; // rango de su rol más alto (-1 si no tiene ninguno)
    permissions: ReadonlySet<string>;
}

export type GetAccess = (userId: string) => Promise<Access>;

/** Devuelve el rol creado, o el motivo por el que no se pudo. */
export type InsertRole = (input: CreateRoleInput) => Promise<RoleSummary | 'unknown-permission' | 'name-taken'>;

export type CreateRoleResult =
    | { created: true; role: RoleSummary }
    | { created: false; reason: 'rank' | 'permissions' | 'unknown-permission' | 'name-taken' };

export type CreateRole = (actorId: string, input: CreateRoleInput) => Promise<CreateRoleResult>;

export interface RoleInfo {
    id: string;
    position: number;
    permissions: string[]; // claves dentro del ámbito
}

export interface RoleChanges {
    name?: string;
    position?: number;
    permissions?: string[];
}

export type UpdateRoleRecord = (roleId: string, changes: RoleChanges) => Promise<RoleSummary | 'unknown-permission' | 'name-taken'>;
export type DeleteRoleRecord = (roleId: string) => Promise<void>;

export type UpdateRoleResult =
    | { updated: true; role: RoleSummary }
    | { updated: false; reason: 'not-found' | 'rank' | 'permissions' | 'unknown-permission' | 'name-taken' };

export type UpdateRole = (actorId: string, roleId: string, changes: RoleChanges) => Promise<UpdateRoleResult>;
export type DeleteRole = (actorId: string, roleId: string) => Promise<'ok' | 'not-found' | 'rank'>;

export type FindRole = (roleId: string) => Promise<RoleInfo | null>;
export type FindUserId = (username: string) => Promise<string | null>;
export type SetMembership = (userId: string, roleId: string, assignedByUserId: string) => Promise<void>;
export type UnsetMembership = (userId: string, roleId: string) => Promise<void>;

export type MembershipResult = 'ok' | 'role-not-found' | 'user-not-found' | 'rank' | 'user-rank';
export type ChangeMembership = (actorId: string, roleId: string, username: string) => Promise<MembershipResult>;