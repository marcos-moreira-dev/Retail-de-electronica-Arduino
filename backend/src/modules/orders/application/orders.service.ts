import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderChannel,
  OrderStatus,
  Prisma,
  ShippingStatus,
  ShippingType,
} from '@prisma/client';

import { AddOrderItemDto } from '../api/dto/add-order-item.dto';
import { CreateOrderDto } from '../api/dto/create-order.dto';
import { UpdateOrderItemDto } from '../api/dto/update-order-item.dto';
import { UpdateOrderStatusDto } from '../api/dto/update-order-status.dto';
import { UpdateOrderDto } from '../api/dto/update-order.dto';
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
import { OrdersRepository } from '../infrastructure/orders.repository';

const ORDER_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'checkoutPlacedAt',
  'status',
  'channel',
] as const;

type OrderSortField = (typeof ORDER_SORT_FIELDS)[number];

const ORDER_SORTS: Record<
  OrderSortField,
  (direction: SortDirection) => Prisma.OrderOrderByWithRelationInput
> = {
  createdAt: (direction) => ({ createdAt: direction }),
  updatedAt: (direction) => ({ updatedAt: direction }),
  checkoutPlacedAt: (direction) => ({ checkoutPlacedAt: direction }),
  status: (direction) => ({ status: direction }),
  channel: (direction) => ({ channel: direction }),
};

@Injectable()
export class OrdersService {
  constructor(private readonly ordersRepository: OrdersRepository) {}

  private assertOrderEditable(orderStatus: OrderStatus) {
    if (orderStatus !== OrderStatus.BORRADOR) {
      throw new BadRequestException('Order can only be edited in BORRADOR');
    }
  }

  private appendStatusReason(
    currentNotes: string | null,
    next: OrderStatus,
    reason?: string,
  ) {
    const cleanReason = reason?.trim();
    if (!cleanReason) {
      return currentNotes;
    }

    return `${currentNotes ?? ''}\n[${next}] ${cleanReason}`.trim();
  }

  private buildStatusTimestamps(next: OrderStatus) {
    const now = new Date();

    return {
      confirmedAt: next === OrderStatus.CONFIRMADO ? now : undefined,
      packedAt: next === OrderStatus.EMPACADO ? now : undefined,
      shippedAt: next === OrderStatus.ENVIADO ? now : undefined,
      deliveredAt: next === OrderStatus.ENTREGADO ? now : undefined,
      cancelledAt: next === OrderStatus.CANCELADO ? now : undefined,
    };
  }

  private mergeCreateItems(dtoItems: NonNullable<CreateOrderDto['items']>) {
    const itemsBySku = new Map<
      number,
      { skuId: number; quantity: number; estimatedPrice?: number }
    >();

    for (const item of dtoItems) {
      if (item.quantity <= 0) {
        throw new BadRequestException('Quantity must be >= 1');
      }

      const current = itemsBySku.get(item.skuId);
      if (!current) {
        itemsBySku.set(item.skuId, {
          skuId: item.skuId,
          quantity: item.quantity,
          estimatedPrice: item.estimatedPrice,
        });
        continue;
      }

      if (current.estimatedPrice !== item.estimatedPrice) {
        throw new BadRequestException(
          `SKU ${item.skuId} repeated with different estimatedPrice. Combine it manually.`,
        );
      }

      current.quantity += item.quantity;
      itemsBySku.set(item.skuId, current);
    }

    return [...itemsBySku.values()];
  }

  /**
   * Crea pedidos administrativos en una sola mutacion opcionalmente idempotente, para que el
   * backoffice pueda registrar el pedido con sus lineas sin depender de una secuencia fragil.
   */
  async create(dto: CreateOrderDto, options?: { idempotencyKey?: string | null }) {
    const idempotencyKey = options?.idempotencyKey?.trim() || null;
    if (idempotencyKey) {
      const existingOrder = await this.ordersRepository.findOrderByRequestKey(idempotencyKey);
      if (existingOrder) {
        return existingOrder;
      }
    }

    if (dto.customerId) {
      const customer = await this.ordersRepository.findActiveCustomerById(
        dto.customerId,
      );
      if (!customer) {
        throw new NotFoundException(`Customer not found: ${dto.customerId}`);
      }
    }

    const items = dto.items?.length ? this.mergeCreateItems(dto.items) : [];
    if (items.length > 0) {
      const skuIds = items.map((item) => item.skuId);
      const skus = await Promise.all(skuIds.map((skuId) => this.ordersRepository.findActiveSkuById(skuId)));
      const missingSkuIndex = skus.findIndex((sku) => !sku);
      if (missingSkuIndex !== -1) {
        throw new NotFoundException(`SKU not found: ${skuIds[missingSkuIndex]}`);
      }
    }

    try {
      return await this.ordersRepository.createDraftOrder({
        customerId: dto.customerId ?? null,
        channel: dto.channel ?? OrderChannel.WHATSAPP,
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
        const existingOrder = await this.ordersRepository.findOrderByRequestKey(idempotencyKey);
        if (existingOrder) {
          return existingOrder;
        }
      }

      throw error;
    }
  }

  async findAll(params: {
    search?: string;
    status?: OrderStatus;
    channel?: OrderChannel;
    customerId?: number;
    shippingType?: ShippingType;
    shippingStatus?: ShippingStatus;
    hasShipping?: boolean;
    page?: number;
    limit?: number;
    sort?: string;
    order?: string;
  }): Promise<PaginationResult<any>> {
    const { page, limit } = normalizePageLimit(params.page, params.limit);
    const sort = resolveSortQueryParams({
      sort: params.sort,
      order: params.order,
      allowedFields: ORDER_SORT_FIELDS,
      fallback: {
        field: 'createdAt',
        direction: 'desc',
      },
    });

    const normalizedSearch = params.search?.trim();
    const numericSearch =
      normalizedSearch && /^\d+$/.test(normalizedSearch)
        ? Number.parseInt(normalizedSearch, 10)
        : undefined;
    const shippingFilter =
      params.hasShipping === false
        ? { is: null }
        : params.hasShipping === true ||
            params.shippingType ||
            params.shippingStatus
          ? {
              is: {
                ...(params.shippingType ? { type: params.shippingType } : {}),
                ...(params.shippingStatus ? { status: params.shippingStatus } : {}),
              },
            }
          : undefined;

    const where: Prisma.OrderWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.channel ? { channel: params.channel } : {}),
      ...(params.customerId ? { customerId: params.customerId } : {}),
      ...(shippingFilter ? { shipping: shippingFilter } : {}),
      ...(normalizedSearch
        ? {
            OR: [
              ...(numericSearch ? [{ id: numericSearch }] : []),
              {
                publicCode: {
                  contains: normalizedSearch,
                  mode: 'insensitive',
                },
              },
              {
                notes: {
                  contains: normalizedSearch,
                  mode: 'insensitive',
                },
              },
              {
                customer: {
                  is: {
                    OR: [
                      {
                        fullName: {
                          contains: normalizedSearch,
                          mode: 'insensitive',
                        },
                      },
                      {
                        email: {
                          contains: normalizedSearch,
                          mode: 'insensitive',
                        },
                      },
                      {
                        phone: {
                          contains: normalizedSearch,
                          mode: 'insensitive',
                        },
                      },
                    ],
                  },
                },
              },
              {
                shipping: {
                  is: {
                    OR: [
                      {
                        address: {
                          contains: normalizedSearch,
                          mode: 'insensitive',
                        },
                      },
                      {
                        reference: {
                          contains: normalizedSearch,
                          mode: 'insensitive',
                        },
                      },
                      {
                        contact: {
                          contains: normalizedSearch,
                          mode: 'insensitive',
                        },
                      },
                      {
                        contactEmail: {
                          contains: normalizedSearch,
                          mode: 'insensitive',
                        },
                      },
                    ],
                  },
                },
              },
              {
                items: {
                  some: {
                    sku: {
                      skuCode: {
                        contains: normalizedSearch,
                        mode: 'insensitive',
                      },
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const total = await this.ordersRepository.countOrders(where);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = await this.ordersRepository.findOrders(
      where,
      page,
      limit,
      ORDER_SORTS[sort.field](sort.direction),
    );

    return { items, page, limit, total, totalPages };
  }

  async findByPublicCode(publicCode: string) {
    const normalizedCode = publicCode.trim();
    if (!normalizedCode) {
      throw new BadRequestException('publicCode is required');
    }

    const order =
      await this.ordersRepository.findOrderByPublicCode(normalizedCode);
    if (!order) {
      throw new NotFoundException(`Order not found: ${normalizedCode}`);
    }

    return order;
  }

  async findOne(id: number) {
    const order = await this.ordersRepository.findOrderById(id);
    if (!order) {
      throw new NotFoundException(`Order not found: ${id}`);
    }

    return order;
  }

  async update(id: number, dto: UpdateOrderDto) {
    const order = await this.ordersRepository.findOrderById(id);
    if (!order) {
      throw new NotFoundException(`Order not found: ${id}`);
    }

    this.assertOrderEditable(order.status);

    if (dto.customerId !== undefined && dto.customerId !== null) {
      const customer = await this.ordersRepository.findActiveCustomerById(
        dto.customerId,
      );
      if (!customer) {
        throw new NotFoundException(`Customer not found: ${dto.customerId}`);
      }
    }

    return this.ordersRepository.updateOrder(id, {
      customerId:
        dto.customerId === undefined ? order.customerId : dto.customerId,
      channel: dto.channel ?? order.channel,
      notes: dto.notes === undefined ? order.notes : dto.notes?.trim() || null,
    });
  }

  async addItem(orderId: number, dto: AddOrderItemDto) {
    const order = await this.ordersRepository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundException(`Order not found: ${orderId}`);
    }

    this.assertOrderEditable(order.status);

    const sku = await this.ordersRepository.findActiveSkuById(dto.skuId);
    if (!sku) {
      throw new NotFoundException(`SKU not found: ${dto.skuId}`);
    }

    const existing = order.items.find((item) => item.skuId === dto.skuId);
    if (!existing) {
      await this.ordersRepository.createOrderItem({
        orderId,
        skuId: dto.skuId,
        quantity: dto.quantity,
        estimatedPrice: dto.estimatedPrice,
      });

      return this.findOne(orderId);
    }

    if (
      dto.estimatedPrice !== undefined &&
      existing.estimatedPrice !== null &&
      Number(existing.estimatedPrice) !== dto.estimatedPrice
    ) {
      throw new BadRequestException(
        'SKU already exists with different estimatedPrice. Update the item instead.',
      );
    }

    await this.ordersRepository.updateOrderItem(existing.id, {
      quantity: existing.quantity + dto.quantity,
      estimatedPrice:
        dto.estimatedPrice === undefined
          ? existing.estimatedPrice === null
            ? null
            : Number(existing.estimatedPrice)
          : dto.estimatedPrice,
    });

    return this.findOne(orderId);
  }

  async updateItem(orderId: number, itemId: number, dto: UpdateOrderItemDto) {
    const order = await this.ordersRepository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundException(`Order not found: ${orderId}`);
    }

    this.assertOrderEditable(order.status);

    const item = order.items.find((currentItem) => currentItem.id === itemId);
    if (!item || item.orderId !== orderId) {
      throw new NotFoundException(`OrderItem not found: ${itemId}`);
    }

    await this.ordersRepository.updateOrderItem(itemId, {
      quantity: dto.quantity ?? item.quantity,
      estimatedPrice:
        dto.estimatedPrice === undefined
          ? item.estimatedPrice === null
            ? null
            : Number(item.estimatedPrice)
          : dto.estimatedPrice,
    });

    return this.findOne(orderId);
  }

  async deleteItem(orderId: number, itemId: number) {
    const order = await this.ordersRepository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundException(`Order not found: ${orderId}`);
    }

    this.assertOrderEditable(order.status);

    const item = order.items.find((currentItem) => currentItem.id === itemId);
    if (!item || item.orderId !== orderId) {
      throw new NotFoundException(`OrderItem not found: ${itemId}`);
    }

    await this.ordersRepository.deleteOrderItem(itemId);
    return this.findOne(orderId);
  }

  async updateStatus(orderId: number, dto: UpdateOrderStatusDto) {
    const order = await this.ordersRepository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundException(`Order not found: ${orderId}`);
    }

    const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.BORRADOR]: [OrderStatus.CONFIRMADO, OrderStatus.CANCELADO],
      [OrderStatus.CONFIRMADO]: [OrderStatus.EMPACADO, OrderStatus.CANCELADO],
      [OrderStatus.EMPACADO]: [OrderStatus.ENVIADO, OrderStatus.CANCELADO],
      [OrderStatus.ENVIADO]: [OrderStatus.ENTREGADO],
      [OrderStatus.ENTREGADO]: [],
      [OrderStatus.CANCELADO]: [],
    };

    const current = order.status;
    const next = dto.status;

    if (!allowedTransitions[current].includes(next)) {
      throw new BadRequestException(
        `Invalid transition: ${current} -> ${next}`,
      );
    }

    if (next === OrderStatus.CONFIRMADO) {
      if (!order.items.length) {
        throw new BadRequestException('Cannot confirm an order with 0 items');
      }

      const skuIds = order.items.map((item) => item.skuId);
      const stockGroups = await this.ordersRepository.groupStockBySkuIds(skuIds);
      const reservedGroups =
        await this.ordersRepository.groupReservedQuantitiesBySkuIds(
          skuIds,
          order.id,
        );

      const stockMap = buildStockMap(
        stockGroups.map((group) => ({
          skuId: group.skuId,
          type: group.type,
          quantity: group._sum.quantity ?? 0,
        })),
      );

      const reservedMap = new Map<number, number>();
      for (const group of reservedGroups) {
        reservedMap.set(group.skuId, group._sum.quantity ?? 0);
      }

      for (const item of order.items) {
        const stock = stockMap.get(item.skuId) ?? 0;
        const reserved = reservedMap.get(item.skuId) ?? 0;
        const available = stock - reserved;

        if (available < item.quantity) {
          throw new BadRequestException(
            `Insufficient available stock for skuId=${item.skuId}. Stock=${stock}, reserved=${reserved}, available=${available}, required=${item.quantity}`,
          );
        }
      }
    }

    const transitionPayload = {
      status: next,
      notes: this.appendStatusReason(order.notes, next, dto.reason),
      ...this.buildStatusTimestamps(next),
    };

    try {
      if (next === OrderStatus.CONFIRMADO) {
        return await this.ordersRepository.confirmOrderWithStockProtection(orderId, {
          expectedCurrentStatus: current,
          notes: transitionPayload.notes,
          confirmedAt: transitionPayload.confirmedAt,
          packedAt: transitionPayload.packedAt,
          shippedAt: transitionPayload.shippedAt,
          deliveredAt: transitionPayload.deliveredAt,
          cancelledAt: transitionPayload.cancelledAt,
        });
      }

      return await this.ordersRepository.updateStatus(orderId, transitionPayload);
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
}
