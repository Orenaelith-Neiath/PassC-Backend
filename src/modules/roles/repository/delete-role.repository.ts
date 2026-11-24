// src\modules\roles\repository\delete-role.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { DeleteRoleRecord } from '../contract/roles.contract.js';

export const deleteRoleRecord =
    (prisma: PrismaClient): DeleteRoleRecord =>
        async (roleId) => {
            await prisma.role.delete({ where: { id: roleId } }); // borra en cascada sus asignaciones y permisos
        };