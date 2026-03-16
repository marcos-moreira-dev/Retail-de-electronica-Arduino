import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

const cartInclude = {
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
} satisfies Prisma.ShoppingCartInclude;

@Injectable()
export class StorefrontCartRepository {
  constructor(private readonly prisma: PrismaService) {}

  async ensureCartByCustomerAccountId(customerAccountId: number) {
    const existing = await this.prisma.shoppingCart.findUnique({
      where: { customerAccountId },
      include: cartInclude,
    });

    if (existing) {
      return existing;
    }

    return this.prisma.shoppingCart.create({
      data: {
        customerAccountId,
      },
      include: cartInclude,
    });
  }

  findPublishedSkuById(skuId: number) {
    return this.prisma.sku.findFirst({
      where: {
        id: skuId,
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

  upsertItem(data: {
    cartId: number;
    skuId: number;
    quantity: number;
    unitPriceSnapshot: number | null;
  }) {
    return this.prisma.shoppingCartItem.upsert({
      where: {
        cartId_skuId: {
          cartId: data.cartId,
          skuId: data.skuId,
        },
      },
      create: {
        cartId: data.cartId,
        skuId: data.skuId,
        quantity: data.quantity,
        unitPriceSnapshot:
          data.unitPriceSnapshot === null
            ? null
            : new Prisma.Decimal(data.unitPriceSnapshot),
      },
      update: {
        quantity: data.quantity,
        unitPriceSnapshot:
          data.unitPriceSnapshot === null
            ? null
            : new Prisma.Decimal(data.unitPriceSnapshot),
      },
    });
  }

  deleteItem(cartId: number, skuId: number) {
    return this.prisma.shoppingCartItem.deleteMany({
      where: {
        cartId,
        skuId,
      },
    });
  }

  clearCart(cartId: number) {
    return this.prisma.shoppingCartItem.deleteMany({
      where: {
        cartId,
      },
    });
  }
}
