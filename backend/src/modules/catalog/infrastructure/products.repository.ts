import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class ProductsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findCategoryById(id: number) {
    return this.prisma.category.findUnique({
      where: { id },
    });
  }

  count(where: Prisma.ProductWhereInput) {
    return this.prisma.product.count({ where });
  }

  findMany(
    where: Prisma.ProductWhereInput,
    skip: number,
    take: number,
    orderBy: Prisma.ProductOrderByWithRelationInput,
  ) {
    return this.prisma.product.findMany({
      where,
      include: { category: true },
      orderBy,
      skip,
      take,
    });
  }

  findById(id: number) {
    return this.prisma.product.findUnique({
      where: { id },
      include: { category: true, skus: true },
    });
  }

  findRawById(id: number) {
    return this.prisma.product.findUnique({
      where: { id },
    });
  }

  findByIdWithCategory(id: number) {
    return this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
  }

  create(data: Prisma.ProductUncheckedCreateInput) {
    return this.prisma.product.create({
      data,
      include: { category: true },
    });
  }

  update(id: number, data: Prisma.ProductUncheckedUpdateInput) {
    return this.prisma.product.update({
      where: { id },
      data,
      include: { category: true },
    });
  }
}
