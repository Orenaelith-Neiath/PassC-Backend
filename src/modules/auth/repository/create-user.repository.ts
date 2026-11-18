// src\modules\auth\repository\create-user.repository.ts

import type { PrismaClient } from '../../../generated/prisma/client.js';
import type { CreateUser } from '../contract/register.contract.js';

export const createUser =
    (prisma: PrismaClient): CreateUser =>
        async (user) => {
            try {
                const { id } = await prisma.user.create({
                    data: { ...user, status: 'ACTIVE' }, // TEMPORAL: pasa a PENDING cuando exista la verificación
                    select: { id: true },
                });
                return { created: true, id };
            } catch (e) {
                if ((e as { code?: string }).code !== 'P2002') throw e; // solo nos interesan los duplicados
                const emailTaken = (await prisma.user.count({ where: { email: user.email } })) > 0;
                return { created: false, reason: emailTaken ? 'email' : 'identifier' };
            }
        };