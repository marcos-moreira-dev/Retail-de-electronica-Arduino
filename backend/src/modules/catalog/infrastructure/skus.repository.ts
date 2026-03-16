import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class SkusRepository {
  constructor(private readonly prisma: PrismaService) {}

  findProductByIdWithCategory(id: number) {
    return this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
  }

  count(where: Prisma.SkuWhereInput) {
    return this.prisma.sku.count({ where });
  }

  findMany(
    where: Prisma.SkuWhereInput,
    skip: number,
    take: number,
    orderBy: Prisma.SkuOrderByWithRelationInput,
  ) {
    return this.prisma.sku.findMany({
      where,
      include: {
        product: {
          include: { category: true },
        },
      },
      orderBy,
      skip,
      take,
    });
  }

  findById(id: number) {
    return this.prisma.sku.findUnique({
      where: { id },
      include: {
        product: {
          include: { category: true },
        },
      },
    });
  }

  findRawById(id: number) {
    return this.prisma.sku.findUnique({
      where: { id },
    });
  }

  create(data: Prisma.SkuUncheckedCreateInput) {
    return this.prisma.sku.create({
      data,
      include: {
        product: {
          include: { category: true },
        },
      },
    });
  }

  update(id: number, data: Prisma.SkuUncheckedUpdateInput) {
    return this.prisma.sku.update({
      where: { id },
      data,
      include: {
        product: {
          include: { category: true },
        },
      },
    });
  }
}
