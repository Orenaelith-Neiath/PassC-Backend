// prisma\seed.ts

import { createId, init } from '@paralleldrive/cuid2';
import { PrismaPg } from '@prisma/adapter-pg';
import { z } from 'zod';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { passwordHasher } from '../src/plugins/argon.js';

try { process.loadEnvFile(); } catch { }

const env = z
    .object({
        DATABASE_URL: z.url(),
        OWNER_EMAIL: z.string().trim().toLowerCase().pipe(z.email().max(254)),
        OWNER_PASSWORD: z.string().min(12).max(128).optional(),
    })
    .parse(process.env);

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });

const PERMISSIONS = [
    ['users:read', 'Ver usuarios'],
    ['users:update', 'Editar usuarios'],
    ['users:suspend', 'Suspender usuarios'],
    ['roles:manage', 'Crear, editar y borrar roles'],
    ['roles:assign', 'Asignar roles'],
    ['sessions:revoke', 'Cerrar sesiones ajenas'],
] as const;

try {
    for (const [key, description] of PERMISSIONS) {
        await prisma.permission.upsert({
            where: { scope_key: { scope: 'passc', key } },
            create: { scope: 'passc', key, description },
            update: { description },
        });
    }

    const owner = await prisma.role.upsert({
        where: { scope_name: { scope: '*', name: 'OWNER' } },
        create: { scope: '*', name: 'OWNER', position: 1000 },
        update: {},
    });

    const permissions = await prisma.permission.findMany({ select: { id: true } });
    await prisma.rolePermission.createMany({
        data: permissions.map((p) => ({ roleId: owner.id, permissionId: p.id })),
        skipDuplicates: true,
    });

    let user = await prisma.user.findUnique({ where: { email: env.OWNER_EMAIL } });
    if (!user) {
        if (!env.OWNER_PASSWORD) throw new Error('OWNER_PASSWORD es obligatoria para crear la cuenta del dueño');
        user = await prisma.user.create({
            data: {
                uid: init({ length: 8 })().toUpperCase(),
                username: createId(),
                email: env.OWNER_EMAIL,
                passwordHash: await passwordHasher.hash(env.OWNER_PASSWORD),
                status: 'ACTIVE',
            },
        });
    }

    await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: owner.id } },
        create: { userId: user.id, roleId: owner.id },
        update: {},
    });

    console.log('Seed listo.');
} finally {
    await prisma.$disconnect();
}