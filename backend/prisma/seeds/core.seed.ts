import { PrismaClient, Role, RoleName, User } from '@prisma/client';
import bcrypt from 'bcrypt';

import { DEV_PASSWORD, usernameFromName } from './shared.seed';

type UserBlueprint = {
  roleName: RoleName;
  name: string;
  username: string;
  active: boolean;
};

function buildUserBlueprints(): UserBlueprint[] {
  const admins = [
    'Administrador',
    'Coordinadora Comercial',
    'Coordinador Operativo',
    'Supervisora de Plataforma',
    'Lider de Inventario',
    'Analista de Control',
  ];
  const sellers = [
    'Andrea Paredes',
    'Carlos Villon',
    'Melissa Torres',
    'Jorge Mite',
    'Daniela Vera',
    'Pablo Cedeno',
    'Valeria Mendez',
    'Kevin Moran',
    'Paola Zambrano',
    'Roberth Flores',
    'Tatiana Ruiz',
    'Javier Briones',
    'Bianca Pinto',
    'David Villacreses',
    'Sofia Baque',
  ];
  const warehouse = [
    'Luis Saltos',
    'Marlon Villao',
    'Cristina Noboa',
    'Fabian Moran',
    'Ruth Choez',
    'Edison Pita',
    'Mariajo Munoz',
    'Byron Rivas',
    'Nicolas Vera',
  ];

  const blueprints: UserBlueprint[] = [];

  admins.forEach((name, index) => {
    blueprints.push({
      roleName: RoleName.ADMIN,
      name,
      username: index === 0 ? 'admin' : usernameFromName(name),
      active: true,
    });
  });

  sellers.forEach((name, index) => {
    blueprints.push({
      roleName: RoleName.VENDEDOR,
      name,
      username: `seller.${String(index + 1).padStart(2, '0')}`,
      active: index !== sellers.length - 1,
    });
  });

  warehouse.forEach((name, index) => {
    blueprints.push({
      roleName: RoleName.BODEGA,
      name,
      username: `warehouse.${String(index + 1).padStart(2, '0')}`,
      active: index < warehouse.length - 1,
    });
  });

  return blueprints;
}

export async function seedCore(prisma: PrismaClient) {
  const roleNames: RoleName[] = [
    RoleName.ADMIN,
    RoleName.VENDEDOR,
    RoleName.BODEGA,
  ];

  await prisma.role.createMany({
    data: roleNames.map((name) => ({ name })),
  });

  const roles = await prisma.role.findMany();
  const roleByName = roles.reduce(
    (acc, role) => {
      acc[role.name] = role;
      return acc;
    },
    {} as Record<RoleName, Role>,
  );

  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10);
  const users: User[] = [];

  for (const blueprint of buildUserBlueprints()) {
    const user = await prisma.user.create({
      data: {
        roleId: roleByName[blueprint.roleName].id,
        name: blueprint.name,
        username: blueprint.username,
        passwordHash,
        active: blueprint.active,
      },
    });
    users.push(user);
  }

  const usersByRole = users.reduce(
    (acc, user) => {
      const role = roles.find((item) => item.id === user.roleId);
      if (!role) {
        return acc;
      }

      acc[role.name].push(user);
      return acc;
    },
    {
      [RoleName.ADMIN]: [] as User[],
      [RoleName.VENDEDOR]: [] as User[],
      [RoleName.BODEGA]: [] as User[],
    },
  );

  return {
    roleByName,
    users,
    usersByRole,
  };
}
