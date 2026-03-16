import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  count(where: Prisma.CategoryWhereInput) {
    return this.prisma.category.count({ where });
  }

  findMany(
    where: Prisma.CategoryWhereInput,
    skip: number,
    take: number,
    orderBy: Prisma.CategoryOrderByWithRelationInput,
  ) {
    return this.prisma.category.findMany({
      where,
      orderBy,
      skip,
      take,
    });
  }

  findById(id: number) {
    return this.prisma.category.findUnique({
      where: { id },
    });
  }

  create(data: Prisma.CategoryUncheckedCreateInput) {
    return this.prisma.category.create({ data });
  }

  update(id: number, data: Prisma.CategoryUncheckedUpdateInput) {
    return this.prisma.category.update({
      where: { id },
      data,
    });
  }
}
