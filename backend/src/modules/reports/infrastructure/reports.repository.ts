import { Injectable } from '@nestjs/common';
import { OrderChannel, OrderStatus, SaleStatus } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class ReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findClosedSalesForDaily(closedAt?: Record<string, Date>) {
    return this.prisma.sale.findMany({
      where: {
        status: SaleStatus.CERRADA,
        ...(closedAt ? { closedAt } : {}),
      },
      include: {
        items: true,
        payments: true,
      },
      orderBy: {
        closedAt: 'desc',
      },
    });
  }

  findClosedSalesSummary(closedAt?: Record<string, Date>) {
    return this.prisma.sale.findMany({
      where: {
        status: SaleStatus.CERRADA,
        ...(closedAt ? { closedAt } : {}),
      },
      include: {
        customer: true,
        items: {
          include: {
            sku: {
              include: {
                product: true,
              },
            },
          },
        },
        payments: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            username: true,
          },
        },
      },
      orderBy: {
        closedAt: 'desc',
      },
    });
  }

  findSaleItemsForTopProducts(closedAt?: Record<string, Date>) {
    return this.prisma.saleItem.findMany({
      where: {
        sale: {
          status: SaleStatus.CERRADA,
          ...(closedAt ? { closedAt } : {}),
        },
      },
      include: {
        sku: {
          include: {
            product: true,
          },
        },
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

  findActiveSkusForLowStock() {
    return this.prisma.sku.findMany({
      where: {
        active: true,
      },
      include: {
        product: true,
      },
      orderBy: {
        skuCode: 'asc',
      },
    });
  }

  findClosedSalesForTopCustomers(closedAt?: Record<string, Date>) {
    return this.prisma.sale.findMany({
      where: {
        status: SaleStatus.CERRADA,
        customerId: {
          not: null,
        },
        ...(closedAt ? { closedAt } : {}),
      },
      include: {
        customer: true,
        items: true,
      },
    });
  }

  findPendingOrders(channel: OrderChannel, statuses: OrderStatus[]) {
    return this.prisma.order.findMany({
      where: {
        channel,
        status: {
          in: statuses,
        },
      },
      include: {
        customer: true,
        items: {
          include: {
            sku: {
              include: {
                product: true,
              },
            },
          },
        },
        shipping: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
