import { Injectable } from '@nestjs/common';
import { OrderChannel, OrderStatus, Prisma } from '@prisma/client';

import { buildStockMap } from '../../shared/application/stock-balance.util';
import {
  DomainStateConflictError,
  InventoryAvailabilityConflictError,
} from '../../shared/application/transaction-guard.errors';
import { runSerializableTransactionWithRetry } from '../../../prisma/prisma-serializable.util';
import { PrismaService } from '../../../prisma/prisma.service';

const orderDetailInclude = {
  customer: true,
  shipping: true,
  sale: true,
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
} satisfies Prisma.OrderInclude;

@Injectable()
export class OrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveCustomerById(id: number) {
    return this.prisma.customer.findFirst({
      where: {
        id,
        active: true,
      },
    });
  }

  findActiveSkuById(id: number) {
    return this.prisma.sku.findFirst({
      where: {
        id,
        active: true,
        product: {
          active: true,
          category: {
            active: true,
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

  createDraftOrder(data: {
    customerId: number | null;
    channel: OrderChannel;
    requestKey: string | null;
    notes: string | null;
    items?: Array<{
      skuId: number;
      quantity: number;
      estimatedPrice?: number;
    }>;
  }) {
    return this.prisma.order.create({
      data: {
        customerId: data.customerId,
        channel: data.channel,
        requestKey: data.requestKey,
        status: OrderStatus.BORRADOR,
        notes: data.notes,
        items: data.items?.length
          ? {
              create: data.items.map((item) => ({
                skuId: item.skuId,
                quantity: item.quantity,
                estimatedPrice:
                  item.estimatedPrice === undefined
                    ? null
                    : new Prisma.Decimal(item.estimatedPrice),
              })),
            }
          : undefined,
      },
      include: orderDetailInclude,
    });
  }

  findOrderByRequestKey(requestKey: string) {
    return this.prisma.order.findFirst({
      where: { requestKey },
      include: orderDetailInclude,
    });
  }

  countOrders(where: Prisma.OrderWhereInput) {
    return this.prisma.order.count({ where });
  }

  findOrders(
    where: Prisma.OrderWhereInput,
    page: number,
    limit: number,
    orderBy: Prisma.OrderOrderByWithRelationInput,
  ) {
    return this.prisma.order.findMany({
      where,
      include: {
        customer: true,
        shipping: true,
        sale: true,
        items: true,
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  findOrderByPublicCode(publicCode: string) {
    return this.prisma.order.findFirst({
      where: { publicCode },
      include: orderDetailInclude,
    });
  }

  findOrderById(id: number) {
    return this.prisma.order.findUnique({
      where: { id },
      include: orderDetailInclude,
    });
  }

  updateOrder(
    id: number,
    data: {
      customerId: number | null;
      channel: OrderChannel;
      notes: string | null;
    },
  ) {
    return this.prisma.order.update({
      where: { id },
      data,
      include: orderDetailInclude,
    });
  }

  createOrderItem(data: {
    orderId: number;
    skuId: number;
    quantity: number;
    estimatedPrice?: number;
  }) {
    return this.prisma.orderItem.create({
      data: {
        orderId: data.orderId,
        skuId: data.skuId,
        quantity: data.quantity,
        estimatedPrice:
          data.estimatedPrice === undefined
            ? null
            : new Prisma.Decimal(data.estimatedPrice),
      },
    });
  }

  updateOrderItem(
    id: number,
    data: {
      quantity: number;
      estimatedPrice: number | null;
    },
  ) {
    return this.prisma.orderItem.update({
      where: { id },
      data: {
        quantity: data.quantity,
        estimatedPrice:
          data.estimatedPrice === null
            ? null
            : new Prisma.Decimal(data.estimatedPrice),
      },
    });
  }

  deleteOrderItem(id: number) {
    return this.prisma.orderItem.delete({
      where: { id },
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

  groupReservedQuantitiesBySkuIds(skuIds: number[], excludeOrderId?: number) {
    const reservedStatuses: OrderStatus[] = [
      OrderStatus.CONFIRMADO,
      OrderStatus.EMPACADO,
      OrderStatus.ENVIADO,
    ];

    return this.prisma.orderItem.groupBy({
      by: ['skuId'],
      where: {
        skuId: {
          in: skuIds,
        },
        order: {
          status: {
            in: reservedStatuses,
          },
          ...(excludeOrderId ? { id: { not: excludeOrderId } } : {}),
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

  updateStatus(
    id: number,
    data: {
      status: OrderStatus;
      notes: string | null;
      confirmedAt?: Date;
      packedAt?: Date;
      shippedAt?: Date;
      deliveredAt?: Date;
      cancelledAt?: Date;
    },
  ) {
    return this.prisma.order.update({
      where: { id },
      data,
      include: orderDetailInclude,
    });
  }

  /**
   * Reconfirma stock y estado dentro de una transaccion serializable para que la confirmacion de un
   * pedido no reserve unidades que ya fueron comprometidas por otra operacion concurrente.
   */
  confirmOrderWithStockProtection(
    id: number,
    data: {
      expectedCurrentStatus: OrderStatus;
      notes: string | null;
      confirmedAt?: Date;
      packedAt?: Date;
      shippedAt?: Date;
      deliveredAt?: Date;
      cancelledAt?: Date;
    },
  ) {
    return runSerializableTransactionWithRetry(this.prisma, async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: {
          items: true,
          sale: true,
        },
      });

      if (!order || order.status !== data.expectedCurrentStatus) {
        throw new DomainStateConflictError(
          'El pedido cambio de estado mientras se confirmaba. Refresca la vista y vuelve a intentarlo.',
        );
      }

      const skuIds = order.items.map((item) => item.skuId);
      const [stockGroups, reservedGroups] = await Promise.all([
        tx.inventoryMovement.groupBy({
          by: ['skuId', 'type'],
          where: {
            skuId: {
              in: skuIds,
            },
          },
          _sum: {
            quantity: true,
          },
        }),
        tx.orderItem.groupBy({
          by: ['skuId'],
          where: {
            skuId: {
              in: skuIds,
            },
            order: {
              status: {
                in: [
                  OrderStatus.CONFIRMADO,
                  OrderStatus.EMPACADO,
                  OrderStatus.ENVIADO,
                ],
              },
              id: {
                not: id,
              },
              sale: {
                is: null,
              },
            },
          },
          _sum: {
            quantity: true,
          },
        }),
      ]);

      const stockMap = buildStockMap(
        stockGroups.map((group) => ({
          skuId: group.skuId,
          type: group.type,
          quantity: group._sum.quantity ?? 0,
        })),
      );
      const reservedMap = new Map(
        reservedGroups.map((group) => [group.skuId, group._sum.quantity ?? 0]),
      );

      for (const item of order.items) {
        const stock = stockMap.get(item.skuId) ?? 0;
        const reserved = reservedMap.get(item.skuId) ?? 0;
        const available = stock - reserved;

        if (available < item.quantity) {
          throw new InventoryAvailabilityConflictError(
            `Insufficient available stock for skuId=${item.skuId}. Stock=${stock}, reserved=${reserved}, available=${available}, required=${item.quantity}`,
          );
        }
      }

      const updated = await tx.order.updateMany({
        where: {
          id,
          status: data.expectedCurrentStatus,
        },
        data: {
          status: OrderStatus.CONFIRMADO,
          notes: data.notes,
          confirmedAt: data.confirmedAt,
          packedAt: data.packedAt,
          shippedAt: data.shippedAt,
          deliveredAt: data.deliveredAt,
          cancelledAt: data.cancelledAt,
        },
      });

      if (updated.count !== 1) {
        throw new DomainStateConflictError(
          'El pedido cambio de estado mientras se confirmaba. Refresca la vista y vuelve a intentarlo.',
        );
      }

      return tx.order.findUniqueOrThrow({
        where: { id },
        include: orderDetailInclude,
      });
    });
  }
}
