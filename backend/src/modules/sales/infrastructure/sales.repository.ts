import { Injectable } from '@nestjs/common';
import {
  InventoryReasonCode,
  MovementType,
  Prisma,
  SaleStatus,
} from '@prisma/client';

import { buildStockMap } from '../../shared/application/stock-balance.util';
import {
  DomainStateConflictError,
  InventoryAvailabilityConflictError,
} from '../../shared/application/transaction-guard.errors';
import { runSerializableTransactionWithRetry } from '../../../prisma/prisma-serializable.util';
import { PrismaService } from '../../../prisma/prisma.service';

const saleListInclude = {
  customer: true,
  order: true,
  createdBy: {
    include: {
      role: true,
    },
  },
  items: true,
  payments: true,
} satisfies Prisma.SaleInclude;

const saleDetailInclude = {
  customer: true,
  order: true,
  createdBy: {
    include: {
      role: true,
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
  movements: {
    include: {
      createdBy: {
        include: {
          role: true,
        },
      },
    },
  },
  returns: true,
} satisfies Prisma.SaleInclude;

@Injectable()
export class SalesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveUserById(id: number) {
    return this.prisma.user.findFirst({
      where: {
        id,
        active: true,
      },
      include: {
        role: true,
      },
    });
  }

  findActiveCustomerById(id: number) {
    return this.prisma.customer.findFirst({
      where: {
        id,
        active: true,
      },
    });
  }

  findOrderWithSaleById(id: number) {
    return this.prisma.order.findUnique({
      where: { id },
      include: {
        sale: true,
      },
    });
  }

  findActiveSkusByIds(ids: number[]) {
    return this.prisma.sku.findMany({
      where: {
        id: {
          in: ids,
        },
        active: true,
        product: {
          active: true,
          category: {
            active: true,
          },
        },
      },
      select: {
        id: true,
      },
    });
  }

  createSale(data: {
    customerId: number | null;
    orderId: number | null;
    createdById: number;
    requestKey: string | null;
    notes: string | null;
    items: Array<{
      skuId: number;
      quantity: number;
      unitPrice: number;
      discount: number;
    }>;
  }) {
    return this.prisma.sale.create({
      data: {
        customerId: data.customerId,
        orderId: data.orderId,
        createdById: data.createdById,
        requestKey: data.requestKey,
        status: SaleStatus.ABIERTA,
        notes: data.notes,
        items: {
          create: data.items.map((item) => ({
            skuId: item.skuId,
            quantity: item.quantity,
            unitPrice: new Prisma.Decimal(item.unitPrice),
            discount: new Prisma.Decimal(item.discount),
          })),
        },
      },
      include: saleDetailInclude,
    });
  }

  /**
   * Busca una venta creada con la misma llave de idempotencia y el mismo actor para devolver el
   * resultado durable de un retry en lugar de volver a insertar la venta completa.
   */
  findSaleByRequestKey(createdById: number, requestKey: string) {
    return this.prisma.sale.findFirst({
      where: {
        createdById,
        requestKey,
      },
      include: saleDetailInclude,
    });
  }

  countSales(where: Prisma.SaleWhereInput) {
    return this.prisma.sale.count({ where });
  }

  findSales(
    where: Prisma.SaleWhereInput,
    page: number,
    limit: number,
    orderBy: Prisma.SaleOrderByWithRelationInput,
  ) {
    return this.prisma.sale.findMany({
      where,
      include: saleListInclude,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  findSaleById(id: number) {
    return this.prisma.sale.findUnique({
      where: { id },
      include: saleDetailInclude,
    });
  }

  findSaleForClosing(id: number) {
    return this.prisma.sale.findUnique({
      where: { id },
      include: {
        items: true,
        movements: true,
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

  closeSale(
    id: number,
    data: {
      notes: string | null;
      createdById: number;
      reason: string | null;
      items: Array<{ skuId: number; quantity: number }>;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.sale.update({
        where: { id },
        data: {
          status: SaleStatus.CERRADA,
          notes: data.notes,
          closedAt: new Date(),
        },
      });

      await tx.inventoryMovement.createMany({
        data: data.items.map((item) => ({
          skuId: item.skuId,
          type: MovementType.SALIDA,
          quantity: item.quantity,
          reason: data.reason || 'Venta cerrada',
          reasonCode: InventoryReasonCode.CIERRE_VENTA,
          saleId: id,
          createdById: data.createdById,
        })),
      });

      return tx.sale.findUniqueOrThrow({
        where: { id },
        include: saleDetailInclude,
      });
    });
  }

  /**
   * Reconfirma stock y estado en una transaccion serializable para que la venta no pueda cerrarse
   * dos veces ni consumir unidades que otra operacion ya retiro entre validacion y commit.
   */
  closeSaleWithInventoryProtection(
    id: number,
    data: {
      notes: string | null;
      createdById: number;
      reason: string | null;
      expectedStatus: SaleStatus;
    },
  ) {
    return runSerializableTransactionWithRetry(this.prisma, async (tx) => {
      const sale = await tx.sale.findUnique({
        where: { id },
        include: {
          items: true,
          movements: true,
        },
      });

      if (!sale || sale.status !== data.expectedStatus) {
        throw new DomainStateConflictError(
          'La venta cambio de estado mientras se cerraba. Refresca la vista y vuelve a intentarlo.',
        );
      }

      if (sale.movements.length > 0) {
        throw new DomainStateConflictError(
          'La venta ya genero movimientos de inventario y no puede cerrarse otra vez.',
        );
      }

      const skuIds = sale.items.map((item) => item.skuId);
      const stockGroups = await tx.inventoryMovement.groupBy({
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

      const stockMap = buildStockMap(
        stockGroups.map((group) => ({
          skuId: group.skuId,
          type: group.type,
          quantity: group._sum.quantity ?? 0,
        })),
      );

      for (const item of sale.items) {
        const stock = stockMap.get(item.skuId) ?? 0;
        if (stock < item.quantity) {
          throw new InventoryAvailabilityConflictError(
            `Insufficient stock for skuId=${item.skuId}. Stock=${stock}, required=${item.quantity}`,
          );
        }
      }

      const updated = await tx.sale.updateMany({
        where: {
          id,
          status: data.expectedStatus,
          closedAt: null,
        },
        data: {
          status: SaleStatus.CERRADA,
          notes: data.notes,
          closedAt: new Date(),
        },
      });

      if (updated.count !== 1) {
        throw new DomainStateConflictError(
          'La venta cambio de estado mientras se cerraba. Refresca la vista y vuelve a intentarlo.',
        );
      }

      await tx.inventoryMovement.createMany({
        data: sale.items.map((item) => ({
          skuId: item.skuId,
          type: MovementType.SALIDA,
          quantity: item.quantity,
          reason: data.reason || 'Venta cerrada',
          reasonCode: InventoryReasonCode.CIERRE_VENTA,
          saleId: id,
          createdById: data.createdById,
        })),
      });

      return tx.sale.findUniqueOrThrow({
        where: { id },
        include: saleDetailInclude,
      });
    });
  }

  createPayment(
    saleId: number,
    data: {
      requestKey: string | null;
      method: Prisma.PaymentCreateInput['method'];
      amount: number;
      reference: string | null;
    },
  ) {
    return this.prisma.payment.create({
      data: {
        saleId,
        requestKey: data.requestKey,
        method: data.method,
        amount: new Prisma.Decimal(data.amount),
        reference: data.reference,
      },
    });
  }

  /**
   * Rehidrata un pago ya registrado con la misma llave sobre la misma venta para soportar retries
   * de UX o de red sin generar cobros duplicados en el historial administrativo.
   */
  findPaymentByRequestKey(saleId: number, requestKey: string) {
    return this.prisma.payment.findFirst({
      where: {
        saleId,
        requestKey,
      },
    });
  }
}
