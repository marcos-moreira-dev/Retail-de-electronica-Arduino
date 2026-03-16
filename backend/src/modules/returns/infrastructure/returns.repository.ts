import { Injectable } from '@nestjs/common';
import {
  InventoryReasonCode,
  MovementType,
  Prisma,
  ReturnCondition,
  ReturnReasonCode,
} from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

const returnDetailInclude = {
  sale: true,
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
  movements: true,
} satisfies Prisma.ProductReturnInclude;

@Injectable()
export class ReturnsRepository {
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

  findSaleById(id: number) {
    return this.prisma.sale.findUnique({
      where: { id },
    });
  }

  findSaleWithReturnsById(id: number) {
    return this.prisma.sale.findUnique({
      where: { id },
      include: {
        items: true,
        returns: {
          include: {
            items: true,
          },
        },
      },
    });
  }

  groupReturnedQuantitiesBySale(saleId: number) {
    return this.prisma.returnItem.groupBy({
      by: ['skuId'],
      where: {
        return: {
          saleId,
        },
      },
      _sum: {
        quantity: true,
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

  createReturnWithMovements(
    saleId: number,
    data: {
      createdById: number;
      requestKey: string | null;
      reasonCode?: ReturnReasonCode;
      reason: string | null;
      items: Array<{
        skuId: number;
        quantity: number;
        condition: ReturnCondition;
      }>;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.productReturn.create({
        data: {
          saleId,
          createdById: data.createdById,
          requestKey: data.requestKey,
          reasonCode: data.reasonCode ?? ReturnReasonCode.OTRO,
          reason: data.reason,
          items: {
            create: data.items.map((item) => ({
              skuId: item.skuId,
              quantity: item.quantity,
              condition: item.condition ?? ReturnCondition.NUEVO,
            })),
          },
        },
        include: returnDetailInclude,
      });

      await tx.inventoryMovement.createMany({
        data: data.items.map((item) => ({
          skuId: item.skuId,
          type: MovementType.DEVOLUCION,
          quantity: item.quantity,
          reason: data.reason || 'Devolucion de cliente',
          reasonCode: InventoryReasonCode.DEVOLUCION_CLIENTE,
          returnId: created.id,
          createdById: data.createdById,
        })),
      });

      return tx.productReturn.findUnique({
        where: { id: created.id },
        include: returnDetailInclude,
      });
    });
  }

  findReturnByRequestKey(saleId: number, requestKey: string) {
    return this.prisma.productReturn.findFirst({
      where: {
        saleId,
        requestKey,
      },
      include: returnDetailInclude,
    });
  }

  countReturns(where: Prisma.ProductReturnWhereInput) {
    return this.prisma.productReturn.count({ where });
  }

  findReturns(
    where: Prisma.ProductReturnWhereInput,
    page: number,
    limit: number,
    orderBy: Prisma.ProductReturnOrderByWithRelationInput,
  ) {
    return this.prisma.productReturn.findMany({
      where,
      include: {
        createdBy: {
          include: {
            role: true,
          },
        },
        items: true,
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  findReturnById(id: number) {
    return this.prisma.productReturn.findUnique({
      where: { id },
      include: returnDetailInclude,
    });
  }
}
