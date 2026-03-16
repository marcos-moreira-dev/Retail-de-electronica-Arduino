import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class RolesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(orderBy: Prisma.RoleOrderByWithRelationInput) {
    return this.prisma.role.findMany({
      orderBy,
    });
  }
}
