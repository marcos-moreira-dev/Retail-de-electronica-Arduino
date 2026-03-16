import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import {
  AdminCustomer,
  AdminOrderDetail,
  AdminOrderItemDetail,
  AdminSku,
} from '../../core/api/admin-api.models';
import { buildAdminIdempotencyKey } from '../../shared/utils/admin-idempotency.util';
import {
  AdminOrderDetailFacade,
  NewOrderItemState,
  OrderGeneralFormState,
  OrderItemEditorState,
  OrderShippingFormState,
} from './admin-order-detail.facade';

type OrderDetailResult =
  | { ok: true; order: AdminOrderDetail; requestKey?: string | null }
  | { ok: false; message: string; requestKey?: string | null };

@Injectable({ providedIn: 'root' })
/**
 * Orquesta lecturas y mutaciones del detalle de pedidos para que el componente no tenga que mezclar
 * estado visual con la secuencia exacta de llamadas API, payloads e idempotencia de shipping.
 */
export class AdminOrderDetailFlowFacade {
  private readonly api = inject(AdminApiService);
  private readonly orderDetailFacade = inject(AdminOrderDetailFacade);

  async loadOrder(id: number): Promise<AdminOrderDetail> {
    return firstValueFrom(this.api.getOrder(id));
  }

  async loadFormOptions(): Promise<{ customerOptions: AdminCustomer[]; skuOptions: AdminSku[] }> {
    const [customers, skus] = await Promise.all([
      firstValueFrom(
        this.api.listCustomers({
          page: 1,
          size: 100,
          sort: 'fullName',
          order: 'asc',
        }),
      ),
      firstValueFrom(
        this.api.listSkus({
          active: true,
          page: 1,
          size: 100,
          sort: 'skuCode',
          order: 'asc',
        }),
      ),
    ]);

    return {
      customerOptions: customers.items.filter((item) => item.active),
      skuOptions: skus.items,
    };
  }

  async saveGeneralData(
    order: AdminOrderDetail,
    form: OrderGeneralFormState,
  ): Promise<AdminOrderDetail> {
    return firstValueFrom(
      this.api.updateOrder(
        order.id,
        this.orderDetailFacade.buildGeneralUpdatePayload(form),
      ),
    );
  }

  async saveStatus(
    order: AdminOrderDetail,
    nextStatus: AdminOrderDetail['status'],
    reason: string,
  ): Promise<AdminOrderDetail> {
    return firstValueFrom(
      this.api.updateOrderStatus(
        order.id,
        this.orderDetailFacade.buildStatusUpdatePayload(nextStatus, reason),
      ),
    );
  }

  async saveShipping(
    order: AdminOrderDetail,
    form: OrderShippingFormState,
    currentRequestKey: string | null,
  ): Promise<OrderDetailResult> {
    const shippingPayload = this.orderDetailFacade.buildShippingPayloads(form);
    if (!shippingPayload.ok) {
      return { ok: false, message: shippingPayload.message, requestKey: currentRequestKey };
    }

    let requestKey = currentRequestKey;

    if (!order.shipping) {
      requestKey ??= buildAdminIdempotencyKey('order-shipping-create');
      await firstValueFrom(
        this.api.createOrderShipping(order.id, shippingPayload.payload.createPayload, {
          idempotencyKey: requestKey,
        }),
      );
    } else {
      await firstValueFrom(
        this.api.updateOrderShipping(order.id, shippingPayload.payload.updatePayload),
      );
    }

    const refreshedOrder = await firstValueFrom(this.api.getOrder(order.id));
    return { ok: true, order: refreshedOrder, requestKey: null };
  }

  async addItem(
    order: AdminOrderDetail,
    form: NewOrderItemState,
  ): Promise<OrderDetailResult> {
    const itemPayload = this.orderDetailFacade.buildNewItemPayload(form);
    if (!itemPayload.ok) {
      return { ok: false, message: itemPayload.message };
    }

    const updatedOrder = await firstValueFrom(
      this.api.addOrderItem(order.id, itemPayload.payload),
    );

    return { ok: true, order: updatedOrder };
  }

  async saveItem(
    order: AdminOrderDetail,
    item: AdminOrderItemDetail,
    editor: OrderItemEditorState | undefined,
  ): Promise<OrderDetailResult> {
    const itemPayload = this.orderDetailFacade.buildUpdateItemPayload(editor);
    if (!itemPayload.ok) {
      return { ok: false, message: itemPayload.message };
    }

    const updatedOrder = await firstValueFrom(
      this.api.updateOrderItem(order.id, item.id, itemPayload.payload),
    );

    return { ok: true, order: updatedOrder };
  }

  async removeItem(
    order: AdminOrderDetail,
    item: AdminOrderItemDetail,
  ): Promise<AdminOrderDetail> {
    return firstValueFrom(this.api.deleteOrderItem(order.id, item.id));
  }
}
