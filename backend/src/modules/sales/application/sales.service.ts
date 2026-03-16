import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SaleStatus, Prisma } from '@prisma/client';

import { AddPaymentDto } from '../api/dto/add-payment.dto';
import { CreateSaleDto } from '../api/dto/create-sale.dto';
import { UpdateSaleStatusDto } from '../api/dto/update-sale-status.dto';
import { parseDateOrThrow } from '../../shared/application/date.util';
import {
  normalizePageLimit,
  PaginationResult,
} from '../../shared/application/pagination.util';
import { buildStockMap } from '../../shared/application/stock-balance.util';
import {
  DomainStateConflictError,
  InventoryAvailabilityConflictError,
} from '../../shared/application/transaction-guard.errors';
import {
  resolveSortQueryParams,
  SortDirection,
} from '../../../common/utils/sort-query';
import { SalesRepository } from '../infrastructure/sales.repository';

const SALE_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'status',
  'closedAt',
] as const;

type SaleSortField = (typeof SALE_SORT_FIELDS)[number];

const SALE_SORTS: Record<
  SaleSortField,
  (direction: SortDirection) => Prisma.SaleOrderByWithRelationInput
> = {
  createdAt: (direction) => ({ createdAt: direction }),
  updatedAt: (direction) => ({ updatedAt: direction }),
  status: (direction) => ({ status: direction }),
  closedAt: (direction) => ({ closedAt: direction }),
};

@Injectable()
export class SalesService {
  constructor(private readonly salesRepository: SalesRepository) {}

  private mergeItems(dtoItems: CreateSaleDto['items']) {
    const itemsBySku = new Map<
      number,
      { skuId: number; quantity: number; unitPrice: number; discount: number }
    >();

    for (const item of dtoItems) {
      const discount = item.discount ?? 0;

      if (item.quantity <= 0) {
        throw new BadRequestException('Quantity must be >= 1');
      }
      if (item.unitPrice < 0) {
        throw new BadRequestException('Unit price must be >= 0');
      }
      if (discount < 0) {
        throw new BadRequestException('Discount must be >= 0');
      }

      const current = itemsBySku.get(item.skuId);
      if (!current) {
        itemsBySku.set(item.skuId, {
          skuId: item.skuId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount,
        });
        continue;
      }

      if (current.unitPrice !== item.unitPrice) {
        throw new BadRequestException(
          `SKU ${item.skuId} repeated with different unitPrice. Combine it manually.`,
        );
      }

      current.quantity += item.quantity;
      current.discount += discount;
      itemsBySku.set(item.skuId, current);
    }

    return [...itemsBySku.values()];
  }

  private appendClosingReason(currentNotes: string | null, reason?: string) {
    const cleanReason = reason?.trim();
    if (!cleanReason) {
      return currentNotes;
    }

    return `${currentNotes ?? ''}\n[CERRADA] ${cleanReason}`.trim();
  }

  /**
   * Registra ventas manuales con soporte de idempotencia por actor para que un reintento del admin
   * recupere la misma venta ya persistida en vez de duplicar el documento comercial.
   */
  async create(dto: CreateSaleDto, options?: { idempotencyKey?: string | null }) {
    if (!dto.items?.length) {
      throw new BadRequestException('Sale must contain at least 1 item');
    }
    if (!Number.isInteger(dto.createdById) || Number(dto.createdById) <= 0) {
      throw new BadRequestException('createdById is required');
    }

    const user = await this.salesRepository.findActiveUserById(dto.createdById);
    if (!user) {
      throw new NotFoundException(`User not found: ${dto.createdById}`);
    }

    const idempotencyKey = options?.idempotencyKey?.trim() || null;
    if (idempotencyKey) {
      const existingSale = await this.salesRepository.findSaleByRequestKey(
        dto.createdById,
        idempotencyKey,
      );
      if (existingSale) {
        return existingSale;
      }
    }

    if (dto.customerId) {
      const customer = await this.salesRepository.findActiveCustomerById(
        dto.customerId,
      );
      if (!customer) {
        throw new NotFoundException(`Customer not found: ${dto.customerId}`);
      }
    }

    if (dto.orderId) {
      const order = await this.salesRepository.findOrderWithSaleById(dto.orderId);
      if (!order) {
        throw new NotFoundException(`Order not found: ${dto.orderId}`);
      }
      if (order.sale) {
        throw new BadRequestException(`Order ${dto.orderId} already has a sale`);
      }
    }

    const items = this.mergeItems(dto.items);
    const skuIds = items.map((item) => item.skuId);
    const skus = await this.salesRepository.findActiveSkusByIds(skuIds);
    const skuSet = new Set(skus.map((sku) => sku.id));
    const missingSku = skuIds.find((skuId) => !skuSet.has(skuId));
    if (missingSku) {
      throw new NotFoundException(`SKU not found: ${missingSku}`);
    }

    try {
      return await this.salesRepository.createSale({
        customerId: dto.customerId ?? null,
        orderId: dto.orderId ?? null,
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
        const existingSale = await this.salesRepository.findSaleByRequestKey(
          dto.createdById,
          idempotencyKey,
        );
        if (existingSale) {
          return existingSale;
        }
      }

      throw error;
    }
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    status?: SaleStatus;
    from?: string;
    to?: string;
    sort?: string;
    order?: string;
  }): Promise<PaginationResult<any>> {
    const { page, limit } = normalizePageLimit(params.page, params.limit);
    const fromDate = parseDateOrThrow(params.from, 'from');
    const toDate = parseDateOrThrow(params.to, 'to');
    const sort = resolveSortQueryParams({
      sort: params.sort,
      order: params.order,
      allowedFields: SALE_SORT_FIELDS,
      fallback: {
        field: 'createdAt',
        direction: 'desc',
      },
    });

    const where: Prisma.SaleWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(fromDate || toDate
        ? {
            createdAt: {
              ...(fromDate ? { gte: fromDate } : {}),
              ...(toDate ? { lte: toDate } : {}),
            },
          }
        : {}),
    };

    const total = await this.salesRepository.countSales(where);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = await this.salesRepository.findSales(
      where,
      page,
      limit,
      SALE_SORTS[sort.field](sort.direction),
    );

    return { items, page, limit, total, totalPages };
  }

  async findOne(id: number) {
    const sale = await this.salesRepository.findSaleById(id);
    if (!sale) {
      throw new NotFoundException(`Sale not found: ${id}`);
    }

    return sale;
  }

  async updateStatus(id: number, dto: UpdateSaleStatusDto) {
    const sale = await this.salesRepository.findSaleForClosing(id);
    if (!sale) {
      throw new NotFoundException(`Sale not found: ${id}`);
    }

    if (sale.status !== SaleStatus.ABIERTA) {
      throw new BadRequestException(
        `Sale cannot change status from ${sale.status}`,
      );
    }
    if (dto.status !== SaleStatus.CERRADA) {
      throw new BadRequestException(
        `Invalid status transition to ${dto.status}`,
      );
    }
    if (!sale.items.length) {
      throw new BadRequestException('Cannot close a sale with 0 items');
    }
    if (sale.movements.length) {
      throw new BadRequestException('Sale already has inventory movements');
    }

    const skuIds = sale.items.map((item) => item.skuId);
    const stockGroups = await this.salesRepository.groupStockBySkuIds(skuIds);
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
        throw new BadRequestException(
          `Insufficient stock for skuId=${item.skuId}. Stock=${stock}, required=${item.quantity}`,
        );
      }
    }

    try {
      return await this.salesRepository.closeSaleWithInventoryProtection(id, {
        notes: this.appendClosingReason(sale.notes, dto.reason),
        createdById: sale.createdById,
        reason: dto.reason?.trim() || null,
        expectedStatus: sale.status,
      });
    } catch (error) {
      if (error instanceof InventoryAvailabilityConflictError) {
        throw new BadRequestException(error.message);
      }

      if (error instanceof DomainStateConflictError) {
        throw new ConflictException(error.message);
      }

      throw error;
    }
  }

  /**
   * Registra pagos con una llave durable por venta para tolerar reintentos del backoffice sin
   * duplicar el movimiento financiero cuando el primer submit ya alcanzo a persistirse.
   */
  async addPayment(
    saleId: number,
    dto: AddPaymentDto,
    options?: { idempotencyKey?: string | null },
  ) {
    const sale = await this.salesRepository.findSaleById(saleId);
    if (!sale) {
      throw new NotFoundException(`Sale not found: ${saleId}`);
    }

    if (dto.amount < 0) {
      throw new BadRequestException('Payment amount must be >= 0');
    }

    const idempotencyKey = options?.idempotencyKey?.trim() || null;
    if (idempotencyKey) {
      const existingPayment = await this.salesRepository.findPaymentByRequestKey(
        saleId,
        idempotencyKey,
      );
      if (existingPayment) {
        return sale;
      }
    }

    try {
      await this.salesRepository.createPayment(saleId, {
        requestKey: idempotencyKey,
        method: dto.method,
        amount: dto.amount,
        reference: dto.reference?.trim() || null,
      });
    } catch (error) {
      if (
        idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existingPayment = await this.salesRepository.findPaymentByRequestKey(
          saleId,
          idempotencyKey,
        );
        if (existingPayment) {
          return sale;
        }
      }

      throw error;
    }

    const updated = await this.salesRepository.findSaleById(saleId);
    if (!updated) {
      throw new NotFoundException(`Sale not found: ${saleId}`);
    }

    return updated;
  }
}
