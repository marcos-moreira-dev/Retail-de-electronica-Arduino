import { Injectable } from '@angular/core';

import {
  AdminOrderDetail,
  AdminSku,
  CreateAdminSalePayload
} from '../../core/api/admin-api.models';

export type SaleItemDraft = {
  skuId: number | null;
  quantity: number;
  unitPrice: number | null;
  discount: number;
};

export type SaleFormState = {
  customerId: number | null;
  orderId: number | null;
  notes: string;
  items: SaleItemDraft[];
};

type SaleSubmissionResult =
  | { ok: true; payload: CreateAdminSalePayload }
  | { ok: false; message: string };

@Injectable({ providedIn: 'root' })
/**
 * Encapsula la logica del formulario de ventas manuales para separar calculos, validaciones y
 * construccion del payload del componente que solo deberia orquestar experiencia y navegacion.
 */
export class AdminSaleFormFacade {
  createEmptyForm(): SaleFormState {
    return {
      customerId: null,
      orderId: null,
      notes: '',
      items: [this.createEmptyItem()]
    };
  }

  createEmptyItem(): SaleItemDraft {
    return {
      skuId: null,
      quantity: 1,
      unitPrice: null,
      discount: 0
    };
  }

  lineTotal(item: SaleItemDraft): number {
    const unitPrice = item.unitPrice ?? 0;
    const discount = item.discount ?? 0;
    const quantity = item.quantity ?? 0;
    return quantity * unitPrice - discount;
  }

  itemsTotal(items: SaleItemDraft[]): number {
    return items.reduce((total, item) => total + this.lineTotal(item), 0);
  }

  /**
   * Convierte un pedido administrativo en una precarga de items de venta preservando cantidades y
   * precio estimado del pedido cuando existe, o el precio de referencia del SKU como fallback.
   */
  buildItemsFromOrder(order: AdminOrderDetail, skuOptions: AdminSku[]): SaleItemDraft[] {
    if (order.items.length === 0) {
      return [this.createEmptyItem()];
    }

    return order.items.map((item) => {
      const sku = skuOptions.find((candidate) => candidate.id === item.skuId);

      return {
        skuId: item.skuId,
        quantity: item.quantity,
        unitPrice:
          item.estimatedPrice !== null
            ? Number(item.estimatedPrice)
            : sku?.referencePrice !== null && sku?.referencePrice !== undefined
              ? Number(sku.referencePrice)
              : 0,
        discount: 0
      };
    });
  }

  /**
   * Valida y normaliza el borrador comercial antes de enviarlo al backend para que descuentos,
   * cantidades, duplicados y lineas vacias se resuelvan del lado cliente con mensajes claros.
   */
  buildSubmission(form: SaleFormState): SaleSubmissionResult {
    const normalizedItems = form.items
      .map((item) => ({
        skuId: item.skuId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discount: item.discount
      }))
      .filter(
        (item) => item.skuId !== null || item.unitPrice !== null || item.discount > 0 || item.quantity !== 1
      );

    if (normalizedItems.length === 0) {
      return { ok: false, message: 'Agrega al menos un item a la venta.' };
    }

    for (const item of normalizedItems) {
      if (!item.skuId || item.skuId <= 0) {
        return { ok: false, message: 'Cada item necesita un SKU valido.' };
      }

      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        return { ok: false, message: 'Cada item necesita una cantidad entera mayor a 0.' };
      }

      if (item.unitPrice === null || !Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
        return { ok: false, message: 'Cada item necesita un precio unitario valido.' };
      }

      if (!Number.isFinite(item.discount) || item.discount < 0) {
        return { ok: false, message: 'Cada item necesita un descuento mayor o igual a 0.' };
      }

      if (item.discount > item.quantity * item.unitPrice) {
        return { ok: false, message: 'El descuento no puede superar el subtotal bruto de la linea.' };
      }
    }

    const duplicatedSkuId = this.findDuplicatedSkuId(normalizedItems);
    if (duplicatedSkuId !== null) {
      return {
        ok: false,
        message: `El SKU ${duplicatedSkuId} esta repetido. Combina cantidades antes de registrar la venta.`
      };
    }

    return {
      ok: true,
      payload: {
        customerId: form.customerId || undefined,
        orderId: form.orderId || undefined,
        notes: this.optionalText(form.notes),
        items: normalizedItems as Array<{ skuId: number; quantity: number; unitPrice: number; discount: number }>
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
