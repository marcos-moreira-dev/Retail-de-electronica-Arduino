import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ShippingType } from '@prisma/client';

import {
  buildPaginationMeta,
  normalizePagination,
} from '../../../common/utils/pagination';
import {
  DomainStateConflictError,
  InventoryAvailabilityConflictError,
} from '../../shared/application/transaction-guard.errors';
import { CreateStorefrontOrderDto } from '../api/dto/create-storefront-order.dto';
import { estimateStorefrontDelivery } from './storefront-delivery-estimate.util';
import { StorefrontOrderRenderer } from '../infrastructure/storefront-order-renderer';
import { StorefrontOrderRepository } from '../infrastructure/storefront-order.repository';

@Injectable()
export class StorefrontOrderService {
  constructor(
    private readonly storefrontOrderRepository: StorefrontOrderRepository,
    private readonly storefrontOrderRenderer: StorefrontOrderRenderer,
  ) {}

  private buildTrackingTimeline(order: {
    createdAt: Date;
    checkoutPlacedAt: Date | null;
    confirmedAt: Date | null;
    packedAt: Date | null;
    shippedAt: Date | null;
    deliveredAt: Date | null;
    cancelledAt: Date | null;
  }) {
    return [
      {
        key: 'created',
        label: 'Orden creada',
        completed: true,
        occurredAt: order.createdAt.toISOString(),
      },
      {
        key: 'checkout_placed',
        label: 'Checkout confirmado',
        completed: order.checkoutPlacedAt !== null,
        occurredAt: order.checkoutPlacedAt?.toISOString() ?? null,
      },
      {
        key: 'confirmed',
        label: 'Pedido confirmado',
        completed: order.confirmedAt !== null,
        occurredAt: order.confirmedAt?.toISOString() ?? null,
      },
      {
        key: 'packed',
        label: 'Pedido empacado',
        completed: order.packedAt !== null,
        occurredAt: order.packedAt?.toISOString() ?? null,
      },
      {
        key: 'shipped',
        label: 'Pedido enviado',
        completed: order.shippedAt !== null,
        occurredAt: order.shippedAt?.toISOString() ?? null,
      },
      {
        key: 'delivered',
        label: 'Pedido entregado',
        completed: order.deliveredAt !== null,
        occurredAt: order.deliveredAt?.toISOString() ?? null,
      },
      {
        key: 'cancelled',
        label: 'Pedido cancelado',
        completed: order.cancelledAt !== null,
        occurredAt: order.cancelledAt?.toISOString() ?? null,
      },
    ];
  }

  /**
   * Crea una orden web desde el carrito y reutiliza el resultado existente cuando el cliente envia
   * la misma llave de idempotencia, protegiendo el checkout frente a reintentos dobles.
   */
  async checkout(
    customerAccountId: number,
    dto: CreateStorefrontOrderDto,
    options?: { idempotencyKey?: string | null },
  ) {
    const account =
      await this.storefrontOrderRepository.findActiveAccountById(customerAccountId);
    if (!account) {
      throw new NotFoundException(
        `Storefront customer account not found: ${customerAccountId}`,
      );
    }

    const idempotencyKey = options?.idempotencyKey?.trim() || null;
    if (idempotencyKey) {
      const existingOrder =
        await this.storefrontOrderRepository.findWebOrderByCheckoutRequestKey(
          account.customerId,
          idempotencyKey,
        );
      if (existingOrder) {
        return this.mapOrder(existingOrder);
      }
    }

    const cart = await this.storefrontOrderRepository.findCartByCustomerAccountId(
      customerAccountId,
    );

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Storefront cart is empty.');
    }

    const shippingType = dto.shippingType ?? ShippingType.ENVIO;
    const customerAddresses = account.customer.addresses ?? [];
    const selectedAddress =
      shippingType === ShippingType.ENVIO
        ? dto.addressId !== undefined
          ? customerAddresses.find((address) => address.id === dto.addressId) ?? null
          : customerAddresses.find((address) => address.preferred) ??
            customerAddresses[0] ??
            null
        : null;

    if (shippingType === ShippingType.ENVIO && dto.addressId && !selectedAddress) {
      throw new BadRequestException(
        `Storefront address does not belong to the customer: ${dto.addressId}`,
      );
    }

    const contactPhone =
      dto.contactPhone?.trim() ||
      selectedAddress?.phone?.trim() ||
      account.customer.phone?.trim() ||
      null;
    if (!contactPhone) {
      throw new BadRequestException(
        'Storefront checkout requires contactPhone or a phone saved in profile.',
      );
    }

    const address =
      shippingType === ShippingType.ENVIO
        ? dto.address?.trim() ||
          selectedAddress?.address?.trim() ||
          account.customer.address?.trim() ||
          null
        : null;
    if (shippingType === ShippingType.ENVIO && !address) {
      throw new BadRequestException(
        'Storefront checkout requires address or a saved shipping address.',
      );
    }
    const reference = dto.reference?.trim() || selectedAddress?.reference?.trim() || null;
    const estimatedDelivery = estimateStorefrontDelivery(shippingType, address);

    let order;

    try {
      order = await this.storefrontOrderRepository.createWebOrder({
        customerAccountId,
        customerId: account.customerId,
        idempotencyKey,
        contactPhone,
        shippingType,
        address,
        reference,
        notes: dto.notes?.trim() || null,
        estimatedDelivery,
      });
    } catch (error) {
      if (error instanceof InventoryAvailabilityConflictError) {
        throw new BadRequestException(error.message);
      }

      if (error instanceof DomainStateConflictError) {
        throw new ConflictException(error.message);
      }

      if (
        idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existingOrder =
          await this.storefrontOrderRepository.findWebOrderByCheckoutRequestKey(
            account.customerId,
            idempotencyKey,
          );
        if (existingOrder) {
          return this.mapOrder(existingOrder);
        }
      }

      throw error;
    }

    return this.mapOrder(order);
  }

  async listMyOrders(customerAccountId: number, params: { page?: number; limit?: number }) {
    const account =
      await this.storefrontOrderRepository.findActiveAccountById(customerAccountId);
    if (!account) {
      throw new NotFoundException(
        `Storefront customer account not found: ${customerAccountId}`,
      );
    }

    const { page, limit } = normalizePagination(params);
    const totalItems =
      await this.storefrontOrderRepository.countWebOrdersByCustomer(account.customerId);
    const items = await this.storefrontOrderRepository.findWebOrdersByCustomer(
      account.customerId,
      page,
      limit,
    );

    return {
      items: items.map((item) => this.mapOrder(item)),
      ...buildPaginationMeta(page, limit, totalItems),
    };
  }

  async getMyOrder(customerAccountId: number, publicCode: string) {
    const account =
      await this.storefrontOrderRepository.findActiveAccountById(customerAccountId);
    if (!account) {
      throw new NotFoundException(
        `Storefront customer account not found: ${customerAccountId}`,
      );
    }

    const order = await this.storefrontOrderRepository.findWebOrderByPublicCode(
      account.customerId,
      publicCode,
    );
    if (!order) {
      throw new NotFoundException(`Storefront order not found: ${publicCode}`);
    }

    return this.mapOrder(order);
  }

  async getMyOrderTracking(customerAccountId: number, publicCode: string) {
    const order = await this.getMyOrder(customerAccountId, publicCode);

    return {
      publicCode: order.publicCode,
      status: order.status,
      shipping: order.shipping,
      timeline: order.timeline,
    };
  }

  async getMyOrderDownload(
    customerAccountId: number,
    publicCode: string,
    format: 'html' | 'pdf' = 'html',
  ) {
    const order = await this.getMyOrder(customerAccountId, publicCode);
    const fileName = `orden-web-${order.publicCode}.${format}`;

    const content =
      format === 'pdf'
        ? await this.storefrontOrderRenderer.renderPdf({
            publicCode: order.publicCode,
            generatedAt: order.createdAt,
            customer: {
              name: order.customer.fullName,
              email: order.customer.email,
              phone: order.customer.phone,
            },
            shipping: {
              type: order.shipping.type,
              address: order.shipping.address,
              reference: order.shipping.reference,
              estimatedDeliveryLabel: order.shipping.estimatedDelivery.label,
            },
            items: order.items.map((item) => ({
              skuCode: item.skuCode,
              productName: item.productName,
              quantity: item.quantity,
              unitPrice: item.estimatedPrice,
              subtotal: item.subtotal,
            })),
            totals: order.totals,
            notes: order.notes,
          })
        : this.storefrontOrderRenderer.renderHtml({
            publicCode: order.publicCode,
            generatedAt: order.createdAt,
            customer: {
              name: order.customer.fullName,
              email: order.customer.email,
              phone: order.customer.phone,
            },
            shipping: {
              type: order.shipping.type,
              address: order.shipping.address,
              reference: order.shipping.reference,
              estimatedDeliveryLabel: order.shipping.estimatedDelivery.label,
            },
            items: order.items.map((item) => ({
              skuCode: item.skuCode,
              productName: item.productName,
              quantity: item.quantity,
              unitPrice: item.estimatedPrice,
              subtotal: item.subtotal,
            })),
            totals: order.totals,
            notes: order.notes,
          });

    return {
      fileName,
      contentType:
        format === 'pdf'
          ? 'application/pdf'
          : 'text/html; charset=utf-8',
      content,
    };
  }

  private mapOrder(
    order: Awaited<ReturnType<StorefrontOrderRepository['createWebOrder']>>,
  ) {
    const items = order.items.map((item) => {
      const estimatedPrice = item.estimatedPrice ? Number(item.estimatedPrice) : null;
      const subtotal =
        estimatedPrice === null ? null : (estimatedPrice * item.quantity).toFixed(2);

      return {
        skuId: item.skuId,
        skuCode: item.sku.skuCode,
        productName: item.sku.product.name,
        quantity: item.quantity,
        estimatedPrice:
          estimatedPrice === null ? null : estimatedPrice.toFixed(2),
        subtotal,
      };
    });

    const subtotalValue = items.reduce((sum, item) => {
      return sum + (item.subtotal ? Number(item.subtotal) : 0);
    }, 0);
    const estimatedDelivery = {
      shippingType: order.shipping?.type ?? ShippingType.ENVIO,
      label:
        order.shipping?.estimatedDeliveryLabel ||
        'Entrega hipotetica segun la zona indicada.',
      minHours: order.shipping?.estimatedMinHours ?? 24,
      maxHours: order.shipping?.estimatedMaxHours ?? 48,
    };

    return {
      id: order.id,
      publicCode: order.publicCode || `WEB-PENDIENTE-${order.id}`,
      channel: 'WEB' as const,
      status: order.status,
      createdAt: order.createdAt.toISOString(),
      checkoutPlacedAt: order.checkoutPlacedAt?.toISOString() ?? null,
      confirmedAt: order.confirmedAt?.toISOString() ?? null,
      packedAt: order.packedAt?.toISOString() ?? null,
      shippedAt: order.shippedAt?.toISOString() ?? null,
      deliveredAt: order.deliveredAt?.toISOString() ?? null,
      cancelledAt: order.cancelledAt?.toISOString() ?? null,
      notes: order.notes ?? null,
      customer: {
        id: order.customer?.id ?? 0,
        fullName: order.customer?.fullName ?? 'Cliente no disponible',
        email: order.customer?.email ?? null,
        phone: order.customer?.phone ?? null,
      },
      shipping: {
        type: order.shipping?.type ?? ShippingType.ENVIO,
        status: order.shipping?.status ?? 'PENDIENTE',
        address: order.shipping?.address ?? null,
        reference: order.shipping?.reference ?? null,
        contact: order.shipping?.contact ?? null,
        contactEmail: order.shipping?.contactEmail ?? order.customer?.email ?? null,
        estimatedDelivery,
      },
      items,
      totals: {
        subtotal: subtotalValue.toFixed(2),
        shippingCost: '0.00',
        total: subtotalValue.toFixed(2),
      },
      timeline: this.buildTrackingTimeline(order),
      downloadUrl: `/api/v1/storefront/orders/${order.publicCode}/download`,
      pdfDownloadUrl: `/api/v1/storefront/orders/${order.publicCode}/download.pdf`,
    };
  }
}
