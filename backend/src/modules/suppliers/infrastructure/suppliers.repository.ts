import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class SuppliersRepository {
  constructor(private readonly prisma: PrismaService) {}

  count(where: Prisma.SupplierWhereInput) {
    return this.prisma.supplier.count({ where });
  }

  findMany(
    where: Prisma.SupplierWhereInput,
    page: number,
    limit: number,
    orderBy: Prisma.SupplierOrderByWithRelationInput,
  ) {
    return this.prisma.supplier.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  findById(id: number) {
    return this.prisma.supplier.findUnique({ where: { id } });
  }

  create(data: Prisma.SupplierCreateInput) {
    return this.prisma.supplier.create({ data });
  }

  update(id: number, data: Prisma.SupplierUpdateInput) {
    return this.prisma.supplier.update({
      where: { id },
      data,
    });
  }
}
