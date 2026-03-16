import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  count(where: Prisma.UserWhereInput) {
    return this.prisma.user.count({ where });
  }

  findMany(
    where: Prisma.UserWhereInput,
    page: number,
    limit: number,
    orderBy: Prisma.UserOrderByWithRelationInput,
  ) {
    return this.prisma.user.findMany({
      where,
      select: {
        id: true,
        roleId: true,
        role: true,
        name: true,
        username: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  findRoleById(id: number) {
    return this.prisma.role.findUnique({ where: { id } });
  }

  findById(id: number) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        roleId: true,
        role: true,
        name: true,
        username: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  findRawById(id: number) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  create(data: Prisma.UserUncheckedCreateInput) {
    return this.prisma.user.create({
      data,
      select: {
        id: true,
        roleId: true,
        role: true,
        name: true,
        username: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  update(id: number, data: Prisma.UserUncheckedUpdateInput) {
    return this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        roleId: true,
        role: true,
        name: true,
        username: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
