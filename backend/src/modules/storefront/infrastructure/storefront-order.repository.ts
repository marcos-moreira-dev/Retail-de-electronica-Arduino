import { Injectable } from '@nestjs/common';
import {
  OrderChannel,
  OrderStatus,
  Prisma,
  ShippingStatus,
  ShippingType,
} from '@prisma/client';

import { buildStockMap } from '../../shared/application/stock-balance.util';
import {
  DomainStateConflictError,
  InventoryAvailabilityConflictError,
} from '../../shared/application/transaction-guard.errors';
import { PrismaService } from '../../../prisma/prisma.service';
import { runSerializableTransactionWithRetry } from '../../../prisma/prisma-serializable.util';

const storefrontOrderDetailInclude = {
  customer: true,
  shipping: true,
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

const storefrontAccountForOrderInclude = {
  customer: {
    include: {
      addresses: {
        where: {
          active: true,
        },
        orderBy: [{ preferred: 'desc' }, { updatedAt: 'desc' }],
      },
    },
  },
} satisfies Prisma.CustomerAccountInclude;

@Injectable()
export class StorefrontOrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveAccountById(id: number) {
    return this.prisma.customerAccount.findFirst({
      where: {
        id,
        active: true,
        customer: {
          active: true,
        },
      },
      include: storefrontAccountForOrderInclude,
    });
  }

  findCartByCustomerAccountId(customerAccountId: number) {
    return this.prisma.shoppingCart.findUnique({
      where: {
        customerAccountId,
      },
      include: {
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
            in: [OrderStatus.CONFIRMADO, OrderStatus.EMPACADO, OrderStatus.ENVIADO],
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

  async createWebOrder(data: {
    customerAccountId: number;
    customerId: number;
    idempotencyKey?: string | null;
    contactPhone: string;
    shippingType: ShippingType;
    address: string | null;
    reference: string | null;
    notes: string | null;
    estimatedDelivery: {
      label: string;
      minHours: number;
      maxHours: number;
    };
  }) {
    /**
     * Relee carrito y stock dentro de una transaccion serializable para que dos checkouts del mismo
     * comprador no puedan confirmar la misma cesta en paralelo ni consumir stock ya agotado.
     */
    return runSerializableTransactionWithRetry(this.prisma, async (tx) => {
      const account = await tx.customerAccount.findUnique({
        where: {
          id: data.customerAccountId,
        },
      });

      const cart = await tx.shoppingCart.findUnique({
        where: {
          customerAccountId: data.customerAccountId,
        },
        include: {
          items: {
            include: {
              sku: true,
            },
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        const existingOrder = await this.findExistingCheckoutByRequestKeyTx(
          tx,
          data.customerId,
          data.idempotencyKey,
        );
        if (existingOrder) {
          return existingOrder;
        }

        throw new DomainStateConflictError(
          'El carrito cambio durante el checkout. Refresca la pagina y vuelve a intentarlo.',
        );
      }

      const skuIds = cart.items.map((item) => item.skuId);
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

      for (const item of cart.items) {
        const availableStock =
          (stockMap.get(item.skuId) ?? 0) - (reservedMap.get(item.skuId) ?? 0);
        if (availableStock < item.quantity) {
          throw new InventoryAvailabilityConflictError(
            `Insufficient stock for storefront checkout skuId=${item.skuId}`,
          );
        }
      }

      await tx.customer.update({
        where: {
          id: data.customerId,
        },
        data: {
          phone: data.contactPhone,
          ...(data.shippingType === ShippingType.ENVIO && data.address
            ? {
                address: data.address,
              }
            : {}),
        },
      });

      const created = await tx.order.create({
        data: {
          customerId: data.customerId,
          channel: OrderChannel.WEB,
          checkoutRequestKey: data.idempotencyKey ?? null,
          status: OrderStatus.CONFIRMADO,
          notes: data.notes,
          checkoutPlacedAt: new Date(),
          confirmedAt: new Date(),
          items: {
            create: cart.items.map((item) => ({
              skuId: item.skuId,
              quantity: item.quantity,
              estimatedPrice:
                item.unitPriceSnapshot !== null
                  ? item.unitPriceSnapshot
                  : item.sku.referencePrice !== null
                    ? item.sku.referencePrice
                    : null,
            })),
          },
          shipping: {
            create: {
              type: data.shippingType,
              status: ShippingStatus.PENDIENTE,
              address: data.address,
              reference: data.reference,
              contact: data.contactPhone,
              contactEmail: account?.email ?? null,
              estimatedDeliveryLabel: data.estimatedDelivery.label,
              estimatedMinHours: data.estimatedDelivery.minHours,
              estimatedMaxHours: data.estimatedDelivery.maxHours,
            },
          },
        },
      });

      const publicCode = this.buildPublicCode(created.id);

      const updatedOrderCount = await tx.order.updateMany({
        where: { id: created.id, publicCode: null },
        data: {
          publicCode,
        },
      });

      if (updatedOrderCount.count !== 1) {
        throw new DomainStateConflictError(
          'La orden web cambio durante la confirmacion. Refresca y vuelve a intentar.',
        );
      }

      if (account) {
        await tx.customerAccount.update({
          where: {
            id: account.id,
          },
          data: {
            lastLoginAt: new Date(),
          },
        });
      }

      const deletedCartItems = await tx.shoppingCartItem.deleteMany({
        where: {
          cartId: cart.id,
          id: {
            in: cart.items.map((item) => item.id),
          },
        },
      });

      if (deletedCartItems.count !== cart.items.length) {
        throw new DomainStateConflictError(
          'El carrito cambio durante el checkout. Refresca la pagina y vuelve a intentarlo.',
        );
      }

      return tx.order.findUniqueOrThrow({
        where: { id: created.id },
        include: storefrontOrderDetailInclude,
      });
    }).catch(async (error: unknown) => {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        data.idempotencyKey
      ) {
        const existingOrder = await this.findWebOrderByCheckoutRequestKey(
          data.customerId,
          data.idempotencyKey,
        );
        if (existingOrder) {
          return existingOrder;
        }
      }

      throw error;
    });
  }

  countWebOrdersByCustomer(customerId: number) {
    return this.prisma.order.count({
      where: {
        customerId,
        channel: OrderChannel.WEB,
      },
    });
  }

  findWebOrdersByCustomer(customerId: number, page: number, limit: number) {
    return this.prisma.order.findMany({
      where: {
        customerId,
        channel: OrderChannel.WEB,
      },
      include: storefrontOrderDetailInclude,
      orderBy: {
        createdAt: 'desc',
      },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  findWebOrderByPublicCode(customerId: number, publicCode: string) {
    return this.prisma.order.findFirst({
      where: {
        customerId,
        channel: OrderChannel.WEB,
        publicCode,
      },
      include: storefrontOrderDetailInclude,
    });
  }

  /**
   * Permite rehidratar una orden ya creada desde la misma llave de idempotencia para que un retry
   * del checkout recupere el mismo resultado durable en lugar de intentar duplicar la operacion.
   */
  findWebOrderByCheckoutRequestKey(customerId: number, checkoutRequestKey: string) {
    return this.prisma.order.findFirst({
      where: {
        customerId,
        channel: OrderChannel.WEB,
        checkoutRequestKey,
      },
      include: storefrontOrderDetailInclude,
    });
  }

  private findExistingCheckoutByRequestKeyTx(
    tx: Prisma.TransactionClient,
    customerId: number,
    checkoutRequestKey: string | null | undefined,
  ) {
    if (!checkoutRequestKey) {
      return Promise.resolve(null);
    }

    return tx.order.findFirst({
      where: {
        customerId,
        channel: OrderChannel.WEB,
        checkoutRequestKey,
      },
      include: storefrontOrderDetailInclude,
    });
  }

  private buildPublicCode(id: number) {
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `WEB-${stamp}-${id.toString().padStart(6, '0')}`;
  }
}
