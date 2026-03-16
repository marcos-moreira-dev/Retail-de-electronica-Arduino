import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PurchaseStatus } from '@prisma/client';

import {
  normalizePageLimit,
  PaginationResult,
} from '../../shared/application/pagination.util';
import {
  resolveSortQueryParams,
  SortDirection,
} from '../../../common/utils/sort-query';
import { PurchasesRepository } from '../infrastructure/purchases.repository';
import { CreatePurchaseDto } from '../api/dto/create-purchase.dto';
import { UpdatePurchaseStatusDto } from '../api/dto/update-purchase-status.dto';

const PURCHASE_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'status',
  'receivedAt',
] as const;

type PurchaseSortField = (typeof PURCHASE_SORT_FIELDS)[number];

const PURCHASE_SORTS: Record<
  PurchaseSortField,
  (direction: SortDirection) => Prisma.PurchaseOrderByWithRelationInput
> = {
  createdAt: (direction) => ({ createdAt: direction }),
  updatedAt: (direction) => ({ updatedAt: direction }),
  status: (direction) => ({ status: direction }),
  receivedAt: (direction) => ({ receivedAt: direction }),
};

@Injectable()
export class PurchasesService {
  constructor(private readonly purchasesRepository: PurchasesRepository) {}

  private normalizeItems(dtoItems: CreatePurchaseDto['items']) {
    const itemsBySku = new Map<
      number,
      { skuId: number; quantity: number; unitCost: number }
    >();

    for (const item of dtoItems) {
      if (item.quantity <= 0) {
        throw new BadRequestException('Quantity must be >= 1');
      }
      if (item.unitCost < 0) {
        throw new BadRequestException('Unit cost must be >= 0');
      }

      const current = itemsBySku.get(item.skuId);
      if (!current) {
        itemsBySku.set(item.skuId, {
          skuId: item.skuId,
          quantity: item.quantity,
          unitCost: item.unitCost,
        });
        continue;
      }

      if (current.unitCost !== item.unitCost) {
        throw new BadRequestException(
          `SKU ${item.skuId} repeated with different unitCost. Combine it manually.`,
        );
      }

      current.quantity += item.quantity;
      itemsBySku.set(item.skuId, current);
    }

    return [...itemsBySku.values()];
  }

  /**
   * Registra compras administrativas con una llave durable por actor para que un retry del admin
   * pueda devolver la misma compra ya creada sin duplicar el documento de abastecimiento.
   */
  async create(dto: CreatePurchaseDto, options?: { idempotencyKey?: string | null }) {
    if (!dto.items?.length) {
      throw new BadRequestException('Purchase must contain at least 1 item');
    }
    if (!Number.isInteger(dto.createdById) || Number(dto.createdById) <= 0) {
      throw new BadRequestException('createdById is required');
    }

    const supplier = await this.purchasesRepository.findActiveSupplierById(
      dto.supplierId,
    );
    if (!supplier) {
      throw new NotFoundException(`Supplier not found: ${dto.supplierId}`);
    }

    const user = await this.purchasesRepository.findActiveUserById(
      dto.createdById,
    );
    if (!user) {
      throw new NotFoundException(`User not found: ${dto.createdById}`);
    }

    const idempotencyKey = options?.idempotencyKey?.trim() || null;
    if (idempotencyKey) {
      const existingPurchase = await this.purchasesRepository.findPurchaseByRequestKey(
        dto.createdById,
        idempotencyKey,
      );
      if (existingPurchase) {
        return existingPurchase;
      }
    }

    const items = this.normalizeItems(dto.items);
    const skuIds = items.map((item) => item.skuId);
    const skus = await this.purchasesRepository.findActiveSkusByIds(skuIds);
    const skuSet = new Set(skus.map((sku) => sku.id));
    const missingSku = skuIds.find((skuId) => !skuSet.has(skuId));
    if (missingSku) {
      throw new NotFoundException(`SKU not found: ${missingSku}`);
    }

    try {
      return await this.purchasesRepository.createPurchase({
        supplierId: dto.supplierId,
        createdById: dto.createdById,
        requestKey: idempotencyKey,
        notes: dto.notes?.trim() || null,
        items,
      });
    } catch (error) {
      if (
        idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existingPurchase = await this.purchasesRepository.findPurchaseByRequestKey(
          dto.createdById,
          idempotencyKey,
        );
        if (existingPurchase) {
          return existingPurchase;
        }
      }

      throw error;
    }
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    status?: PurchaseStatus;
    supplierId?: number;
    sort?: string;
    order?: string;
  }): Promise<PaginationResult<any>> {
    const { page, limit } = normalizePageLimit(params.page, params.limit);
    const sort = resolveSortQueryParams({
      sort: params.sort,
      order: params.order,
      allowedFields: PURCHASE_SORT_FIELDS,
      fallback: {
        field: 'createdAt',
        direction: 'desc',
      },
    });

    const where: Prisma.PurchaseWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.supplierId ? { supplierId: params.supplierId } : {}),
    };

    const total = await this.purchasesRepository.countPurchases(where);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = await this.purchasesRepository.findPurchases(
      where,
      page,
      limit,
      PURCHASE_SORTS[sort.field](sort.direction),
    );

    return { items, page, limit, total, totalPages };
  }

  async findOne(id: number) {
    const purchase = await this.purchasesRepository.findPurchaseById(id);
    if (!purchase) {
      throw new NotFoundException(`Purchase not found: ${id}`);
    }

    return purchase;
  }

  async updateStatus(
    id: number,
    dto: UpdatePurchaseStatusDto,
    updatedById?: number,
  ) {
    const purchase = await this.purchasesRepository.findPurchaseForStatusUpdate(id);
    if (!purchase) {
      throw new NotFoundException(`Purchase not found: ${id}`);
    }

    if (purchase.status !== PurchaseStatus.REGISTRADA) {
      throw new BadRequestException(
        `Purchase cannot change status from ${purchase.status}`,
      );
    }
    if (
      dto.status !== PurchaseStatus.RECIBIDA &&
      dto.status !== PurchaseStatus.ANULADA
    ) {
      throw new BadRequestException(
        `Invalid status transition to ${dto.status}`,
      );
    }

    if (dto.status === PurchaseStatus.RECIBIDA) {
      if (!purchase.items.length) {
        throw new BadRequestException('Cannot receive a purchase with 0 items');
      }

      const actorId =
        updatedById && updatedById > 0 ? updatedById : purchase.createdById;

      return this.purchasesRepository.receivePurchase(id, {
        actorId,
        currentNotes: purchase.notes,
        reason: dto.reason?.trim() || null,
        items: purchase.items,
      });
    }

    return this.purchasesRepository.cancelPurchase(id, {
      currentNotes: purchase.notes,
      reason: dto.reason?.trim() || null,
    });
  }
}
