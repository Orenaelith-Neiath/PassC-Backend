// src\modules\users\contract\identifier.contract.ts

export type ChangeIdentifier = (userId: string, value: string) => Promise<'updated' | 'taken' | 'unauthorized'>;