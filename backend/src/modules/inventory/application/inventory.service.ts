import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  InventoryReasonCode,
  MovementType,
  Prisma,
} from '@prisma/client';

import { CreateAdjustmentDto } from '../api/dto/create-adjustment.dto';
import { parseDateOrThrow } from '../../shared/application/date.util';
import {
  normalizePageLimit,
  PaginationResult,
} from '../../shared/application/pagination.util';
import { buildStockMap } from '../../shared/application/stock-balance.util';
import {
  resolveSortQueryParams,
  SortDirection,
} from '../../../common/utils/sort-query';
import { InventoryRepository } from '../infrastructure/inventory.repository';

const STOCK_SORT_FIELDS = [
  'skuCode',
  'minStock',
  'referencePrice',
  'createdAt',
] as const;

type StockSortField = (typeof STOCK_SORT_FIELDS)[number];

const STOCK_SORTS: Record<
  StockSortField,
  (direction: SortDirection) => Prisma.SkuOrderByWithRelationInput
> = {
  skuCode: (direction) => ({ skuCode: direction }),
  minStock: (direction) => ({ minStock: direction }),
  referencePrice: (direction) => ({ referencePrice: direction }),
  createdAt: (direction) => ({ createdAt: direction }),
};

const MOVEMENT_SORT_FIELDS = [
  'createdAt',
  'quantity',
  'type',
  'skuId',
] as const;

type MovementSortField = (typeof MOVEMENT_SORT_FIELDS)[number];

const MOVEMENT_SORTS: Record<
  MovementSortField,
  (
    direction: SortDirection,
  ) => Prisma.InventoryMovementOrderByWithRelationInput
> = {
  createdAt: (direction) => ({ createdAt: direction }),
  quantity: (direction) => ({ quantity: direction }),
  type: (direction) => ({ type: direction }),
  skuId: (direction) => ({ skuId: direction }),
};

type InventoryMovementResponse = {
  id: number;
  skuId: number;
  type: MovementType;
  quantity: number;
  reason: string | null;
  reasonCode: InventoryReasonCode | null;
  purchaseId: number | null;
  saleId: number | null;
  returnId: number | null;
  createdAt: Date;
  createdBy: { id: number; name: string; username: string } | null;
  sku: {
    id: number;
    skuCode: string;
    product: { id: number; name: string; category: { id: number; name: string } };
  };
};

@Injectable()
export class InventoryService {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  private mapMovementResponse(movement: {
    id: number;
    skuId: number;
    type: MovementType;
    quantity: number;
    reason: string | null;
    reasonCode: InventoryReasonCode | null;
    purchaseId: number | null;
    saleId: number | null;
    returnId: number | null;
    createdAt: Date;
    createdBy: { id: number; name: string; username: string } | null;
    sku: {
      id: number;
      skuCode: string;
      product: { id: number; name: string; category: { id: number; name: string } };
    };
  }): InventoryMovementResponse {
    return {
      id: movement.id,
      skuId: movement.skuId,
      type: movement.type,
      quantity: movement.quantity,
      reason: movement.reason ?? null,
      reasonCode: movement.reasonCode ?? null,
      purchaseId: movement.purchaseId ?? null,
      saleId: movement.saleId ?? null,
      returnId: movement.returnId ?? null,
      createdAt: movement.createdAt,
      createdBy: movement.createdBy
        ? {
            id: movement.createdBy.id,
            name: movement.createdBy.name,
            username: movement.createdBy.username,
          }
        : null,
      sku: {
        id: movement.sku.id,
        skuCode: movement.sku.skuCode,
        product: {
          id: movement.sku.product.id,
          name: movement.sku.product.name,
          category: {
            id: movement.sku.product.category.id,
            name: movement.sku.product.category.name,
          },
        },
      },
    };
  }

  async getStock(params: {
    search?: string;
    page?: number;
    limit?: number;
    sort?: string;
    order?: string;
  }): Promise<
    PaginationResult<{
      skuId: number;
      skuCode: string;
      brand: string | null;
      version: string | null;
      isOriginal: boolean;
      referencePrice: string | null;
      minStock: number;
      belowMinStock: boolean;
      product: {
        id: number;
        name: string;
        category: { id: number; name: string };
      };
      stock: number;
    }>
  > {
    const { page, limit } = normalizePageLimit(params.page, params.limit);
    const search = (params.search || '').trim();
    const sort = resolveSortQueryParams({
      sort: params.sort,
      order: params.order,
      allowedFields: STOCK_SORT_FIELDS,
      fallback: {
        field: 'skuCode',
        direction: 'asc',
      },
    });

    const where: Prisma.SkuWhereInput = {
      active: true,
      product: {
        active: true,
        category: {
          active: true,
        },
      },
      ...(search
        ? {
            OR: [
              { skuCode: { contains: search, mode: 'insensitive' } },
              { brand: { contains: search, mode: 'insensitive' } },
              { version: { contains: search, mode: 'insensitive' } },
              {
                product: {
                  name: { contains: search, mode: 'insensitive' },
                },
              },
              {
                product: {
                  category: {
                    name: { contains: search, mode: 'insensitive' },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const total = await this.inventoryRepository.countActiveSkus(where);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const skus = await this.inventoryRepository.findActiveSkus(
      where,
      page,
      limit,
      STOCK_SORTS[sort.field](sort.direction),
    );
    const skuIds = skus.map((sku) => sku.id);
    const stockGroups =
      skuIds.length > 0
        ? await this.inventoryRepository.groupStockBySkuIds(skuIds)
        : [];

    const stockMap = buildStockMap(
      stockGroups.map((group) => ({
        skuId: group.skuId,
        type: group.type,
        quantity: group._sum.quantity ?? 0,
      })),
    );

    const items = skus.map((sku) => {
      const stock = stockMap.get(sku.id) ?? 0;

      return {
        skuId: sku.id,
        skuCode: sku.skuCode,
        brand: sku.brand ?? null,
        version: sku.version ?? null,
        isOriginal: sku.isOriginal,
        referencePrice: sku.referencePrice ? String(sku.referencePrice) : null,
        minStock: sku.minStock,
        belowMinStock: stock <= sku.minStock,
        product: {
          id: sku.product.id,
          name: sku.product.name,
          category: {
            id: sku.product.category.id,
            name: sku.product.category.name,
          },
        },
        stock,
      };
    });

    return { items, page, limit, total, totalPages };
  }

  async listMovements(params: {
    skuId?: number;
    type?: MovementType;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
    sort?: string;
    order?: string;
  }): Promise<
    PaginationResult<{
      id: number;
      skuId: number;
      type: MovementType;
      quantity: number;
      reason: string | null;
      reasonCode: InventoryReasonCode | null;
      purchaseId: number | null;
      saleId: number | null;
      returnId: number | null;
      createdAt: Date;
      createdBy: { id: number; name: string; username: string } | null;
      sku: {
        id: number;
        skuCode: string;
        product: { id: number; name: string; category: { id: number; name: string } };
      };
    }>
  > {
    const { page, limit } = normalizePageLimit(params.page, params.limit);
    const fromDate = parseDateOrThrow(params.from, 'from');
    const toDate = parseDateOrThrow(params.to, 'to');
    const sort = resolveSortQueryParams({
      sort: params.sort,
      order: params.order,
      allowedFields: MOVEMENT_SORT_FIELDS,
      fallback: {
        field: 'createdAt',
        direction: 'desc',
      },
    });

    const where: Prisma.InventoryMovementWhereInput = {
      ...(params.skuId ? { skuId: params.skuId } : {}),
      ...(params.type ? { type: params.type } : {}),
      ...(fromDate || toDate
        ? {
            createdAt: {
              ...(fromDate ? { gte: fromDate } : {}),
              ...(toDate ? { lte: toDate } : {}),
            },
          }
        : {}),
    };

    const total = await this.inventoryRepository.countMovements(where);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const movements = await this.inventoryRepository.findMovements(
      where,
      page,
      limit,
      MOVEMENT_SORTS[sort.field](sort.direction),
    );

    const items = movements.map((movement) => ({
      id: movement.id,
      skuId: movement.skuId,
      type: movement.type,
      quantity: movement.quantity,
      reason: movement.reason ?? null,
      reasonCode: movement.reasonCode ?? null,
      purchaseId: movement.purchaseId ?? null,
      saleId: movement.saleId ?? null,
      returnId: movement.returnId ?? null,
      createdAt: movement.createdAt,
      createdBy: movement.createdBy
        ? {
            id: movement.createdBy.id,
            name: movement.createdBy.name,
            username: movement.createdBy.username,
          }
        : null,
      sku: {
        id: movement.sku.id,
        skuCode: movement.sku.skuCode,
        product: {
          id: movement.sku.product.id,
          name: movement.sku.product.name,
          category: {
            id: movement.sku.product.category.id,
            name: movement.sku.product.category.name,
          },
        },
      },
    }));

    return { items, page, limit, total, totalPages };
  }

  /**
   * Registra ajustes manuales con una llave durable por actor para que un retry del backoffice no
   * duplique un movimiento de inventario ya persistido por la misma intencion operativa.
   */
  async createAdjustment(
    dto: CreateAdjustmentDto,
    options?: { idempotencyKey?: string | null },
  ): Promise<InventoryMovementResponse> {
    if (!Number.isInteger(dto.createdById) || Number(dto.createdById) <= 0) {
      throw new BadRequestException('createdById is required');
    }

    const user = await this.inventoryRepository.findActiveUserById(
      dto.createdById,
    );
    if (!user) {
      throw new NotFoundException(`User not found: ${dto.createdById}`);
    }

    const sku = await this.inventoryRepository.findActiveSkuById(dto.skuId);
    if (!sku) {
      throw new NotFoundException(`SKU not found: ${dto.skuId}`);
    }

    if (dto.quantity === 0) {
      throw new BadRequestException('Adjustment quantity cannot be 0');
    }

    const idempotencyKey = options?.idempotencyKey?.trim() || null;
    if (idempotencyKey) {
      const existingMovement = await this.inventoryRepository.findAdjustmentByRequestKey(
        dto.createdById,
        idempotencyKey,
      );
      if (existingMovement) {
        return this.mapMovementResponse(existingMovement);
      }
    }

    try {
      const movement = await this.inventoryRepository.createAdjustment({
        skuId: dto.skuId,
        requestKey: idempotencyKey,
        quantity: dto.quantity,
        reason: dto.reason?.trim() || null,
        reasonCode: dto.reasonCode ?? InventoryReasonCode.AJUSTE_MANUAL,
        createdById: dto.createdById,
      });

      return this.mapMovementResponse(movement);
    } catch (error) {
      if (
        idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return this.createAdjustment(dto, { idempotencyKey });
      }

      throw error;
    }
  }
}
