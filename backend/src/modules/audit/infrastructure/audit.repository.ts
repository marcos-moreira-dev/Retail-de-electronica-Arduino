import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class AuditRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.AuditLogUncheckedCreateInput) {
    return this.prisma.auditLog.create({ data });
  }

  count(where: Prisma.AuditLogWhereInput) {
    return this.prisma.auditLog.count({ where });
  }

  findMany(
    where: Prisma.AuditLogWhereInput,
    skip: number,
    take: number,
    orderBy: Prisma.AuditLogOrderByWithRelationInput,
  ) {
    return this.prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            role: true,
          },
        },
      },
      orderBy,
      skip,
      take,
    });
  }

  findById(id: number) {
    return this.prisma.auditLog.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            role: true,
          },
        },
      },
    });
  }
}
