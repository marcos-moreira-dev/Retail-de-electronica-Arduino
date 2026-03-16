import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { StorefrontApiService } from '../../core/api/storefront-api.service';
import {
  StorefrontOrder,
  StorefrontOrderListResponse,
  StorefrontOrderTracking
} from '../../core/api/storefront-api.models';
import {
  formatOrderStatus,
  formatShippingStatus,
  formatShippingType,
  parseMoney
} from '../../shared/utils/storefront-format.utils';

@Injectable({ providedIn: 'root' })
/**
 * Centraliza lectura y calculos derivados de ordenes del comprador para que historial, detalle,
 * tracking y resumen de cuenta consuman el mismo contrato operativo y de presentacion.
 */
export class StorefrontOrdersFacade {
  private readonly api = inject(StorefrontApiService);

  async loadOrders(page: number, size: number): Promise<StorefrontOrderListResponse> {
    return firstValueFrom(this.api.listOrders({ page, size }));
  }

  async loadOrder(publicCode: string): Promise<StorefrontOrder> {
    if (!publicCode) {
      throw new Error('No se recibio el codigo publico de la orden.');
    }

    return firstValueFrom(this.api.getOrder(publicCode));
  }

  async loadTracking(publicCode: string): Promise<StorefrontOrderTracking> {
    if (!publicCode) {
      throw new Error('No se recibio el codigo publico de la orden.');
    }

    return firstValueFrom(this.api.getOrderTracking(publicCode));
  }

  moneyValue(value: string | null | undefined): number {
    return parseMoney(value ?? null);
  }

  totalValue(order: StorefrontOrder | null): number {
    return parseMoney(order?.totals.total);
  }

  totalSpent(orders: StorefrontOrder[]): number {
    return orders.reduce((total, order) => total + parseMoney(order.totals.total), 0);
  }

  activeOrdersCount(orders: StorefrontOrder[]): number {
    return orders.filter((order) => order.status !== 'ENTREGADO' && order.status !== 'CANCELADO').length;
  }

  orderStatusLabel(order: Pick<StorefrontOrder, 'status'> | Pick<StorefrontOrderTracking, 'status'> | null): string {
    return order ? formatOrderStatus(order.status) : '';
  }

  shippingTypeLabel(order: Pick<StorefrontOrder, 'shipping'> | null): string {
    return order ? formatShippingType(order.shipping.type) : '';
  }

  shippingStatusLabel(
    order: Pick<StorefrontOrder, 'shipping'> | Pick<StorefrontOrderTracking, 'shipping'> | null
  ): string {
    return order ? formatShippingStatus(order.shipping.status) : '';
  }
}
