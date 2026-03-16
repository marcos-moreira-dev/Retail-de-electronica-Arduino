import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class StorefrontCheckoutRepository {
  constructor(private readonly prisma: PrismaService) {}

  findPublishedSkusByIds(skuIds: number[]) {
    return this.prisma.sku.findMany({
      where: {
        id: {
          in: skuIds,
        },
        active: true,
        published: true,
        product: {
          active: true,
          published: true,
          category: {
            active: true,
            published: true,
          },
        },
      },
      include: {
        product: {
          include: {
            category: true,
          },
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
