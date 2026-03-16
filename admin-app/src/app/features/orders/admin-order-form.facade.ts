import { Injectable } from '@angular/core';

import {
  AddAdminOrderItemPayload,
  AdminOrderChannel,
  CreateAdminOrderPayload
} from '../../core/api/admin-api.models';

export type ManualOrderChannel = Exclude<AdminOrderChannel, 'WEB'>;

export type OrderItemDraft = {
  skuId: number | null;
  quantity: number | null;
  estimatedPrice: number | null;
};

export type OrderFormState = {
  customerId: number | null;
  channel: ManualOrderChannel;
  notes: string;
  items: OrderItemDraft[];
};

type OrderSubmissionResult =
  | { ok: true; payload: CreateAdminOrderPayload }
  | { ok: false; message: string };

@Injectable({ providedIn: 'root' })
/**
 * Extrae la semantica del formulario de pedidos manuales para que la pantalla solo orqueste UI y
 * llamadas HTTP, mientras esta facade conserva reglas de validacion, normalizacion y payload.
 */
export class AdminOrderFormFacade {
  createEmptyForm(): OrderFormState {
    return {
      customerId: null,
      channel: 'WHATSAPP',
      notes: '',
      items: [this.createEmptyItem()]
    };
  }

  createEmptyItem(): OrderItemDraft {
    return {
      skuId: null,
      quantity: 1,
      estimatedPrice: null
    };
  }

  /**
   * Convierte el borrador editable del formulario en el comando minimo que entiende el backend,
   * garantizando que no salgan lineas vacias, cantidades invalidas o SKUs repetidos.
   */
  buildSubmission(form: OrderFormState): OrderSubmissionResult {
    const normalizedItems = form.items
      .map((item) => ({
        skuId: item.skuId,
        quantity: item.quantity,
        estimatedPrice: item.estimatedPrice
      }))
      .filter((item) => item.skuId !== null || item.estimatedPrice !== null || item.quantity !== 1);

    if (normalizedItems.length === 0) {
      return { ok: false, message: 'Agrega al menos un item al pedido.' };
    }

    for (const item of normalizedItems) {
      if (!item.skuId || item.skuId <= 0) {
        return { ok: false, message: 'Cada item necesita un SKU valido.' };
      }

      if (!item.quantity || !Number.isInteger(item.quantity) || item.quantity <= 0) {
        return { ok: false, message: 'Cada item necesita una cantidad entera mayor a 0.' };
      }

      if (item.estimatedPrice !== null && (!Number.isFinite(item.estimatedPrice) || item.estimatedPrice < 0)) {
        return { ok: false, message: 'Si defines precio estimado, debe ser mayor o igual a 0.' };
      }
    }

    const duplicatedSkuId = this.findDuplicatedSkuId(normalizedItems);
    if (duplicatedSkuId !== null) {
      return {
        ok: false,
        message: `El SKU ${duplicatedSkuId} esta repetido. Combina cantidades antes de guardar el pedido.`
      };
    }

    return {
      ok: true,
      payload: {
        customerId: form.customerId || undefined,
        channel: form.channel,
        notes: this.optionalText(form.notes),
        items: normalizedItems.map((item) => ({
          skuId: item.skuId as number,
          quantity: item.quantity as number,
          estimatedPrice: item.estimatedPrice ?? undefined
        })) as AddAdminOrderItemPayload[]
      }
    };
  }

  private findDuplicatedSkuId(items: Array<{ skuId: number | null }>): number | null {
    const seen = new Set<number>();

    for (const item of items) {
      if (!item.skuId) {
        continue;
      }

      if (seen.has(item.skuId)) {
        return item.skuId;
      }

      seen.add(item.skuId);
    }

    return null;
  }

  private optionalText(value: string): string | undefined {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }
}
