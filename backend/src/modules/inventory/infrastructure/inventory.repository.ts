import { Injectable } from '@nestjs/common';
import {
  InventoryReasonCode,
  MovementType,
  Prisma,
} from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

const movementDetailInclude = {
  sku: {
    include: {
      product: {
        include: {
          category: true,
        },
      },
    },
  },
  createdBy: {
    include: {
      role: true,
    },
  },
} satisfies Prisma.InventoryMovementInclude;

@Injectable()
export class InventoryRepository {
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

  countActiveSkus(where: Prisma.SkuWhereInput) {
    return this.prisma.sku.count({ where });
  }

  findActiveSkus(
    where: Prisma.SkuWhereInput,
    page: number,
    limit: number,
    orderBy: Prisma.SkuOrderByWithRelationInput,
  ) {
    return this.prisma.sku.findMany({
      where,
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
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

  countMovements(where: Prisma.InventoryMovementWhereInput) {
    return this.prisma.inventoryMovement.count({ where });
  }

  findMovements(
    where: Prisma.InventoryMovementWhereInput,
    page: number,
    limit: number,
    orderBy: Prisma.InventoryMovementOrderByWithRelationInput,
  ) {
    return this.prisma.inventoryMovement.findMany({
      where,
      include: movementDetailInclude,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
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

  createAdjustment(data: {
    skuId: number;
    requestKey: string | null;
    quantity: number;
    reason: string | null;
    reasonCode: InventoryReasonCode;
    createdById: number;
  }) {
    return this.prisma.inventoryMovement.create({
      data: {
        skuId: data.skuId,
        requestKey: data.requestKey,
        type: MovementType.AJUSTE,
        quantity: data.quantity,
        reason: data.reason,
        reasonCode: data.reasonCode,
        createdById: data.createdById,
      },
      include: movementDetailInclude,
    });
  }

  findAdjustmentByRequestKey(createdById: number, requestKey: string) {
    return this.prisma.inventoryMovement.findFirst({
      where: {
        createdById,
        requestKey,
        type: MovementType.AJUSTE,
      },
      include: movementDetailInclude,
    });
  }
}
