import { Injectable } from '@nestjs/common';
import {
  MovementType,
  PurchaseStatus,
  SaleStatus,
} from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class DashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  findClosedSales(closedAt?: Record<string, Date>) {
    return this.prisma.sale.findMany({
      where: {
        status: SaleStatus.CERRADA,
        ...(closedAt ? { closedAt } : {}),
      },
      include: {
        customer: true,
        order: {
          select: {
            id: true,
            channel: true,
          },
        },
        items: {
          include: {
            sku: {
              include: {
                product: {
                  include: {
                    category: true,
                  },
                },
              },
            },
          },
        },
        payments: true,
        returns: {
          select: {
            id: true,
            reasonCode: true,
          },
        },
      },
      orderBy: {
        closedAt: 'desc',
      },
    });
  }

  findOrders(createdAt?: Record<string, Date>) {
    return this.prisma.order.findMany({
      where: {
        ...(createdAt ? { createdAt } : {}),
      },
      include: {
        shipping: true,
        sale: {
          select: {
            id: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  findPurchases(createdAt?: Record<string, Date>) {
    return this.prisma.purchase.findMany({
      where: {
        status: {
          in: [PurchaseStatus.REGISTRADA, PurchaseStatus.RECIBIDA],
        },
        ...(createdAt ? { createdAt } : {}),
      },
      include: {
        supplier: true,
        items: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  findReturns(createdAt?: Record<string, Date>) {
    return this.prisma.productReturn.findMany({
      where: {
        ...(createdAt ? { createdAt } : {}),
      },
      include: {
        items: {
          include: {
            sku: {
              include: {
                product: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  groupInventoryBySkuAndType() {
    return this.prisma.inventoryMovement.groupBy({
      by: ['skuId', 'type'],
      _sum: {
        quantity: true,
      },
    });
  }

  groupAdjustmentReasons(createdAt?: Record<string, Date>) {
    return this.prisma.inventoryMovement.groupBy({
      by: ['reasonCode'],
      where: {
        type: MovementType.AJUSTE,
        ...(createdAt ? { createdAt } : {}),
      },
      _count: {
        id: true,
      },
    });
  }

  findLastMovementBySku() {
    return this.prisma.inventoryMovement.groupBy({
      by: ['skuId'],
      _max: {
        createdAt: true,
      },
    });
  }

  findActiveSkus() {
    return this.prisma.sku.findMany({
      where: {
        active: true,
      },
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
      orderBy: {
        skuCode: 'asc',
      },
    });
  }
}
