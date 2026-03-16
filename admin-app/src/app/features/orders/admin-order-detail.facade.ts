import { Injectable } from '@angular/core';

import {
  AddAdminOrderItemPayload,
  AdminOrderChannel,
  AdminOrderDetail,
  AdminOrderItemDetail,
  AdminOrderStatus,
  AdminShippingStatus,
  AdminShippingType,
  CreateAdminOrderShippingPayload,
  UpdateAdminOrderItemPayload,
  UpdateAdminOrderPayload,
  UpdateAdminOrderShippingPayload,
  UpdateAdminOrderStatusPayload,
} from '../../core/api/admin-api.models';

export type OrderGeneralFormState = {
  customerId: number | null;
  channel: AdminOrderChannel;
  notes: string;
};

export type OrderItemEditorState = {
  quantity: number;
  estimatedPrice: number | null;
};

export type NewOrderItemState = {
  skuId: number | null;
  quantity: number;
  estimatedPrice: number | null;
};

export type OrderShippingFormState = {
  type: AdminShippingType;
  status: AdminShippingStatus;
  address: string;
  reference: string;
  contact: string;
};

type ValidationResult<T> =
  | { ok: true; payload: T }
  | { ok: false; message: string };

@Injectable({ providedIn: 'root' })
/**
 * Reune reglas de formularios, transiciones y normalizacion del detalle de pedidos para que el
 * componente se concentre en UI y llamadas HTTP, no en decidir cada validacion local del flujo.
 */
export class AdminOrderDetailFacade {
  isDraftEditable(order: AdminOrderDetail | null): boolean {
    return order?.status === 'BORRADOR';
  }

  canManageShipping(order: AdminOrderDetail | null): boolean {
    return !!order && order.status !== 'CANCELADO' && order.status !== 'ENTREGADO';
  }

  editableChannels(order: AdminOrderDetail | null): AdminOrderChannel[] {
    return order?.channel === 'WEB'
      ? ['WEB', 'WHATSAPP', 'MOSTRADOR']
      : ['WHATSAPP', 'MOSTRADOR'];
  }

  availableStatuses(order: AdminOrderDetail | null): AdminOrderStatus[] {
    if (!order) {
      return [];
    }

    const transitions: Record<AdminOrderStatus, AdminOrderStatus[]> = {
      BORRADOR: ['CONFIRMADO', 'CANCELADO'],
      CONFIRMADO: ['EMPACADO', 'CANCELADO'],
      EMPACADO: ['ENVIADO', 'CANCELADO'],
      ENVIADO: ['ENTREGADO'],
      ENTREGADO: [],
      CANCELADO: [],
    };

    return transitions[order.status];
  }

  availableShippingStatuses(
    order: AdminOrderDetail | null,
  ): AdminShippingStatus[] {
    const currentStatus = order?.shipping?.status;
    if (!currentStatus) {
      return ['PENDIENTE'];
    }

    const transitions: Record<AdminShippingStatus, AdminShippingStatus[]> = {
      PENDIENTE: ['PENDIENTE', 'EN_RUTA'],
      EN_RUTA: ['EN_RUTA', 'ENTREGADO'],
      ENTREGADO: ['ENTREGADO'],
    };

    return transitions[currentStatus];
  }

  headerLabel(order: AdminOrderDetail | null): string {
    if (!order) {
      return 'Pedido';
    }

    return `${order.channel} / ${order.status}`;
  }

  nextStatus(order: AdminOrderDetail | null): AdminOrderStatus {
    return this.availableStatuses(order)[0] ?? order?.status ?? 'BORRADOR';
  }

  createEmptyGeneralForm(): OrderGeneralFormState {
    return {
      customerId: null,
      channel: 'WHATSAPP',
      notes: '',
    };
  }

  createEmptyNewItemForm(): NewOrderItemState {
    return {
      skuId: null,
      quantity: 1,
      estimatedPrice: null,
    };
  }

  createEmptyShippingForm(): OrderShippingFormState {
    return {
      type: 'ENVIO',
      status: 'PENDIENTE',
      address: '',
      reference: '',
      contact: '',
    };
  }

  generalFormFromOrder(
    order: AdminOrderDetail | null,
  ): OrderGeneralFormState {
    if (!order) {
      return this.createEmptyGeneralForm();
    }

    return {
      customerId: order.customerId,
      channel: order.channel,
      notes: order.notes ?? '',
    };
  }

  itemEditorsFromOrder(
    order: AdminOrderDetail,
  ): Record<number, OrderItemEditorState> {
    return order.items.reduce<Record<number, OrderItemEditorState>>((acc, item) => {
      acc[item.id] = {
        quantity: item.quantity,
        estimatedPrice:
          item.estimatedPrice === null ? null : Number(item.estimatedPrice),
      };
      return acc;
    }, {});
  }

  shippingFormFromOrder(
    order: AdminOrderDetail | null,
  ): OrderShippingFormState {
    if (!order?.shipping) {
      return this.createEmptyShippingForm();
    }

    return {
      type: order.shipping.type,
      status: order.shipping.status,
      address: order.shipping.address ?? '',
      reference: order.shipping.reference ?? '',
      contact: order.shipping.contact ?? '',
    };
  }

  /**
   * Normaliza cambios generales del pedido para que cliente, canal y notas respeten el contrato de
   * update sin propagar strings vacios o ids nulos innecesarios al backend.
   */
  buildGeneralUpdatePayload(
    form: OrderGeneralFormState,
  ): UpdateAdminOrderPayload {
    return {
      customerId: form.customerId || undefined,
      channel: form.channel,
      notes: this.optionalText(form.notes),
    };
  }

  buildStatusUpdatePayload(
    nextStatus: AdminOrderStatus,
    reason: string,
  ): UpdateAdminOrderStatusPayload {
    return {
      status: nextStatus,
      reason: this.optionalText(reason),
    };
  }

  /**
   * Valida el formulario de shipping para que el componente no replique reglas de ENVIO/RETIRO ni
   * la traduccion entre borrador local y payload create/update.
   */
  buildShippingPayloads(
    form: OrderShippingFormState,
  ): ValidationResult<{
    createPayload: CreateAdminOrderShippingPayload;
    updatePayload: UpdateAdminOrderShippingPayload;
  }> {
    const address = this.optionalText(form.address);
    const reference = this.optionalText(form.reference);
    const contact = this.optionalText(form.contact);

    if (form.type === 'ENVIO' && !address) {
      return { ok: false, message: 'Ingresa una direccion para ENVIO.' };
    }

    if (form.type === 'ENVIO' && !contact) {
      return { ok: false, message: 'Ingresa un contacto para ENVIO.' };
    }

    return {
      ok: true,
      payload: {
        createPayload: {
          type: form.type,
          address,
          reference,
          contact,
        },
        updatePayload: {
          type: form.type,
          status: form.status,
          address,
          reference,
          contact,
        },
      },
    };
  }

  buildNewItemPayload(
    form: NewOrderItemState,
  ): ValidationResult<AddAdminOrderItemPayload> {
    if (!form.skuId || form.skuId <= 0) {
      return { ok: false, message: 'Selecciona un SKU valido.' };
    }

    if (!Number.isInteger(form.quantity) || form.quantity <= 0) {
      return { ok: false, message: 'La cantidad debe ser un entero mayor a 0.' };
    }

    if (
      form.estimatedPrice !== null &&
      (!Number.isFinite(form.estimatedPrice) || form.estimatedPrice < 0)
    ) {
      return {
        ok: false,
        message: 'El precio estimado debe ser mayor o igual a 0.',
      };
    }

    return {
      ok: true,
      payload: {
        skuId: form.skuId,
        quantity: form.quantity,
        estimatedPrice: form.estimatedPrice ?? undefined,
      },
    };
  }

  buildUpdateItemPayload(
    editor: OrderItemEditorState | undefined,
  ): ValidationResult<UpdateAdminOrderItemPayload> {
    if (!editor) {
      return { ok: false, message: 'No se pudo abrir el editor del item.' };
    }

    if (!Number.isInteger(editor.quantity) || editor.quantity <= 0) {
      return {
        ok: false,
        message: 'Cada item debe tener una cantidad entera mayor a 0.',
      };
    }

    if (
      editor.estimatedPrice !== null &&
      (!Number.isFinite(editor.estimatedPrice) || editor.estimatedPrice < 0)
    ) {
      return {
        ok: false,
        message: 'El precio estimado debe ser mayor o igual a 0.',
      };
    }

    return {
      ok: true,
      payload: {
        quantity: editor.quantity,
        estimatedPrice: editor.estimatedPrice ?? undefined,
      },
    };
  }

  private optionalText(value: string): string | undefined {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }
}
