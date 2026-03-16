import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class CustomersRepository {
  constructor(private readonly prisma: PrismaService) {}

  count(where: Prisma.CustomerWhereInput) {
    return this.prisma.customer.count({ where });
  }

  findMany(
    where: Prisma.CustomerWhereInput,
    page: number,
    limit: number,
    orderBy: Prisma.CustomerOrderByWithRelationInput,
  ) {
    return this.prisma.customer.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  findById(id: number) {
    return this.prisma.customer.findUnique({ where: { id } });
  }

  create(data: Prisma.CustomerCreateInput) {
    return this.prisma.customer.create({ data });
  }

  update(id: number, data: Prisma.CustomerUpdateInput) {
    return this.prisma.customer.update({
      where: { id },
      data,
    });
  }
}
