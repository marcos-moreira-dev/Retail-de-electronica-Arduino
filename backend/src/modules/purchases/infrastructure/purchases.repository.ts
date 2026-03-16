import { Injectable } from '@nestjs/common';
import {
  InventoryReasonCode,
  MovementType,
  Prisma,
  PurchaseStatus,
} from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

const purchaseDetailInclude = {
  supplier: true,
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
} satisfies Prisma.PurchaseInclude;

@Injectable()
export class PurchasesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveSupplierById(id: number) {
    return this.prisma.supplier.findFirst({
      where: {
        id,
        active: true,
      },
    });
  }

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

  findActiveSkusByIds(ids: number[]) {
    return this.prisma.sku.findMany({
      where: {
        id: {
          in: ids,
        },
        active: true,
      },
      select: {
        id: true,
      },
    });
  }

  createPurchase(data: {
    supplierId: number;
    createdById: number;
    requestKey: string | null;
    notes: string | null;
    items: Array<{ skuId: number; quantity: number; unitCost: number }>;
  }) {
    return this.prisma.purchase.create({
      data: {
        supplierId: data.supplierId,
        createdById: data.createdById,
        requestKey: data.requestKey,
        status: PurchaseStatus.REGISTRADA,
        notes: data.notes,
        items: {
          create: data.items.map((item) => ({
            skuId: item.skuId,
            quantity: item.quantity,
            unitCost: new Prisma.Decimal(item.unitCost),
          })),
        },
      },
      include: purchaseDetailInclude,
    });
  }

  /**
   * Busca una compra ya persistida con la misma llave de idempotencia y el mismo actor para que un
   * retry del backoffice recupere el documento existente sin duplicar la recepcion administrativa.
   */
  findPurchaseByRequestKey(createdById: number, requestKey: string) {
    return this.prisma.purchase.findFirst({
      where: {
        createdById,
        requestKey,
      },
      include: purchaseDetailInclude,
    });
  }

  countPurchases(where: Prisma.PurchaseWhereInput) {
    return this.prisma.purchase.count({ where });
  }

  findPurchases(
    where: Prisma.PurchaseWhereInput,
    page: number,
    limit: number,
    orderBy: Prisma.PurchaseOrderByWithRelationInput,
  ) {
    return this.prisma.purchase.findMany({
      where,
      include: {
        supplier: true,
        createdBy: { include: { role: true } },
        items: true,
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  findPurchaseById(id: number) {
    return this.prisma.purchase.findUnique({
      where: { id },
      include: purchaseDetailInclude,
    });
  }

  findPurchaseForStatusUpdate(id: number) {
    return this.prisma.purchase.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });
  }

  receivePurchase(
    id: number,
    data: {
      actorId: number;
      currentNotes: string | null;
      reason: string | null;
      items: Array<{ skuId: number; quantity: number }>;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.purchase.update({
        where: { id },
        data: {
          status: PurchaseStatus.RECIBIDA,
          receivedAt: new Date(),
          notes: data.reason
            ? `${data.currentNotes ?? ''}\n[RECIBIDA] ${data.reason}`.trim()
            : data.currentNotes,
        },
        include: purchaseDetailInclude,
      });

      await tx.inventoryMovement.createMany({
        data: data.items.map((item) => ({
          skuId: item.skuId,
          type: MovementType.ENTRADA,
          quantity: item.quantity,
          reason: data.reason || 'Recepcion de compra',
          reasonCode: InventoryReasonCode.RECEPCION_COMPRA,
          purchaseId: id,
          createdById: data.actorId,
        })),
      });

      return updated;
    });
  }

  cancelPurchase(
    id: number,
    data: { currentNotes: string | null; reason: string | null },
  ) {
    return this.prisma.purchase.update({
      where: { id },
      data: {
        status: PurchaseStatus.ANULADA,
        notes: data.reason
          ? `${data.currentNotes ?? ''}\n[ANULADA] ${data.reason}`.trim()
          : data.currentNotes,
      },
      include: purchaseDetailInclude,
    });
  }
}
