import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ReturnCondition, SaleStatus } from '@prisma/client';

import {
  resolveSortQueryParams,
  SortDirection,
} from '../../../common/utils/sort-query';
import {
  normalizePageLimit,
  PaginationResult,
} from '../../shared/application/pagination.util';
import { ReturnsRepository } from '../infrastructure/returns.repository';
import { CreateReturnDto } from '../api/dto/create-return.dto';

const RETURN_SORT_FIELDS = ['id', 'createdAt', 'reasonCode', 'createdById'] as const;

type ReturnSortField = (typeof RETURN_SORT_FIELDS)[number];

const RETURN_SORTS: Record<
  ReturnSortField,
  (direction: SortDirection) => Prisma.ProductReturnOrderByWithRelationInput
> = {
  id: (direction) => ({ id: direction }),
  createdAt: (direction) => ({ createdAt: direction }),
  reasonCode: (direction) => ({ reasonCode: direction }),
  createdById: (direction) => ({ createdById: direction }),
};

@Injectable()
export class ReturnsService {
  constructor(private readonly returnsRepository: ReturnsRepository) {}

  private mergeItems(dtoItems: CreateReturnDto['items']) {
    const itemsBySku = new Map<
      number,
      { skuId: number; quantity: number; condition: ReturnCondition }
    >();

    for (const item of dtoItems) {
      if (item.quantity <= 0) {
        throw new BadRequestException('Quantity must be >= 1');
      }

      const condition = item.condition ?? ReturnCondition.NUEVO;
      const current = itemsBySku.get(item.skuId);

      if (!current) {
        itemsBySku.set(item.skuId, {
          skuId: item.skuId,
          quantity: item.quantity,
          condition,
        });
        continue;
      }

      if (current.condition !== condition) {
        throw new BadRequestException(
          `SKU ${item.skuId} repeated with different condition. Combine it manually.`,
        );
      }

      current.quantity += item.quantity;
      itemsBySku.set(item.skuId, current);
    }

    return [...itemsBySku.values()];
  }

  /**
   * Registra devoluciones con una llave durable por venta para que un retry del backoffice no cree
   * dos devoluciones equivalentes cuando la primera ya alcanzo a persistirse correctamente.
   */
  async createForSale(
    saleId: number,
    dto: CreateReturnDto,
    options?: { idempotencyKey?: string | null },
  ) {
    if (!dto.items?.length) {
      throw new BadRequestException('Return must contain at least 1 item');
    }
    if (!Number.isInteger(dto.createdById) || Number(dto.createdById) <= 0) {
      throw new BadRequestException('createdById is required');
    }

    const user = await this.returnsRepository.findActiveUserById(dto.createdById);
    if (!user) {
      throw new NotFoundException(`User not found: ${dto.createdById}`);
    }

    const sale = await this.returnsRepository.findSaleWithReturnsById(saleId);
    if (!sale) {
      throw new NotFoundException(`Sale not found: ${saleId}`);
    }
    if (sale.status !== SaleStatus.CERRADA) {
      throw new BadRequestException('Returns are only allowed for closed sales');
    }

    const idempotencyKey = options?.idempotencyKey?.trim() || null;
    if (idempotencyKey) {
      const existingReturn = await this.returnsRepository.findReturnByRequestKey(
        saleId,
        idempotencyKey,
      );
      if (existingReturn) {
        return existingReturn;
      }
    }

    const items = this.mergeItems(dto.items);

    const soldMap = new Map<number, number>();
    for (const item of sale.items) {
      soldMap.set(item.skuId, (soldMap.get(item.skuId) ?? 0) + item.quantity);
    }

    const returnedGroups =
      await this.returnsRepository.groupReturnedQuantitiesBySale(saleId);
    const returnedMap = new Map<number, number>();
    for (const group of returnedGroups) {
      returnedMap.set(group.skuId, group._sum.quantity ?? 0);
    }

    const skuIds = items.map((item) => item.skuId);
    const notInSale = skuIds.find((skuId) => !soldMap.has(skuId));
    if (notInSale) {
      throw new BadRequestException(
        `SKU ${notInSale} does not belong to sale ${saleId}`,
      );
    }

    for (const item of items) {
      const soldQty = soldMap.get(item.skuId) ?? 0;
      const alreadyReturned = returnedMap.get(item.skuId) ?? 0;
      const newTotalReturned = alreadyReturned + item.quantity;

      if (newTotalReturned > soldQty) {
        throw new BadRequestException(
          `Return exceeds sold quantity for skuId=${item.skuId}. Sold=${soldQty}, alreadyReturned=${alreadyReturned}, tryingToReturn=${item.quantity}`,
        );
      }
    }

    const skus = await this.returnsRepository.findActiveSkusByIds(skuIds);
    const skuSet = new Set(skus.map((sku) => sku.id));
    const missingSku = skuIds.find((skuId) => !skuSet.has(skuId));
    if (missingSku) {
      throw new NotFoundException(`SKU not found or inactive: ${missingSku}`);
    }

    try {
      return await this.returnsRepository.createReturnWithMovements(saleId, {
        createdById: dto.createdById,
        requestKey: idempotencyKey,
        reasonCode: dto.reasonCode,
        reason: dto.reason?.trim() || null,
        items,
      });
    } catch (error) {
      if (
        idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existingReturn = await this.returnsRepository.findReturnByRequestKey(
          saleId,
          idempotencyKey,
        );
        if (existingReturn) {
          return existingReturn;
        }
      }

      throw error;
    }
  }

  async findBySale(
    saleId: number,
    params?: { page?: number; limit?: number; sort?: string; order?: string },
  ): Promise<PaginationResult<any>> {
    const { page, limit } = normalizePageLimit(params?.page, params?.limit);
    const sort = resolveSortQueryParams({
      sort: params?.sort,
      order: params?.order,
      allowedFields: RETURN_SORT_FIELDS,
      fallback: {
        field: 'createdAt',
        direction: 'desc',
      },
    });

    const sale = await this.returnsRepository.findSaleById(saleId);
    if (!sale) {
      throw new NotFoundException(`Sale not found: ${saleId}`);
    }

    const where: Prisma.ProductReturnWhereInput = { saleId };
    const total = await this.returnsRepository.countReturns(where);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = await this.returnsRepository.findReturns(
      where,
      page,
      limit,
      RETURN_SORTS[sort.field](sort.direction),
    );

    return { items, page, limit, total, totalPages };
  }

  async findOne(returnId: number) {
    const productReturn = await this.returnsRepository.findReturnById(returnId);
    if (!productReturn) {
      throw new NotFoundException(`Return not found: ${returnId}`);
    }

    return productReturn;
  }
}
