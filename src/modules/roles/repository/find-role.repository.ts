// src\modules\roles\repository\find-role.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { FindRole } from '../contract/roles.contract.js';

export const findRole =
  (prisma: PrismaClient, scope: string): FindRole =>
    async (roleId) => {
      const role = await prisma.role.findFirst({
        where: { id: roleId, scope },
        select: { id: true, position: true, permissions: { select: { permission: { select: { key: true } } } } },
      });
      return role && { id: role.id, position: role.position, permissions: role.permissions.map((p) => p.permission.key) };
    };