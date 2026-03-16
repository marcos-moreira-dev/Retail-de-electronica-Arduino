import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class StorefrontRepository {
  constructor(private readonly prisma: PrismaService) {}

  findPublishedCategories() {
    return this.prisma.category.findMany({
      where: {
        active: true,
        published: true,
        products: {
          some: {
            active: true,
            published: true,
            skus: {
              some: {
                active: true,
                published: true,
              },
            },
          },
        },
      },
      select: {
        id: true,
        name: true,
        description: true,
        products: {
          where: {
            active: true,
            published: true,
            skus: {
              some: {
                active: true,
                published: true,
              },
            },
          },
          select: {
            id: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  countPublishedProducts(where: Prisma.ProductWhereInput) {
    return this.prisma.product.count({ where });
  }

  findPublishedProducts(where: Prisma.ProductWhereInput, page: number, limit: number) {
    return this.prisma.product.findMany({
      where,
      include: {
        category: true,
        skus: {
          where: {
            active: true,
            published: true,
          },
          orderBy: [
            { isOriginal: 'desc' },
            { skuCode: 'asc' },
          ],
        },
      },
      orderBy: {
        name: 'asc',
      },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  findPublishedProductById(id: number) {
    return this.prisma.product.findFirst({
      where: {
        id,
        active: true,
        published: true,
        category: {
          active: true,
          published: true,
        },
      },
      include: {
        category: true,
        skus: {
          where: {
            active: true,
            published: true,
          },
          orderBy: [
            { isOriginal: 'desc' },
            { skuCode: 'asc' },
          ],
        },
      },
    });
  }

  groupStockBySkuIds(skuIds: number[]) {
    return this.prisma.inventoryMovement.groupBy({
      by: ['skuId', 'type'],
      where: {
        skuId: {
          in: skuIds,
        },
      },
      _sum: {
        quantity: true,
      },
    });
  }

  groupReservedQuantitiesBySkuIds(skuIds: number[]) {
    return this.prisma.orderItem.groupBy({
      by: ['skuId'],
      where: {
        skuId: {
          in: skuIds,
        },
        order: {
          status: {
            in: ['CONFIRMADO', 'EMPACADO', 'ENVIADO'],
          },
          sale: {
            is: null,
          },
        },
      },
      _sum: {
        quantity: true,
      },
    });
  }
}
