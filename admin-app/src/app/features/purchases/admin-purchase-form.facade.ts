import { Injectable } from '@angular/core';

import { CreateAdminPurchasePayload } from '../../core/api/admin-api.models';

export type PurchaseItemDraft = {
  skuId: number | null;
  quantity: number | null;
  unitCost: number | null;
};

export type PurchaseFormState = {
  supplierId: number | null;
  notes: string;
  items: PurchaseItemDraft[];
};

type PurchaseSubmissionResult =
  | { ok: true; payload: CreateAdminPurchasePayload }
  | { ok: false; message: string };

@Injectable({ providedIn: 'root' })
/**
 * Reune las reglas del formulario de compras para mantener fuera del componente la validacion de
 * lineas, deteccion de duplicados y normalizacion del comando que consume el backend.
 */
export class AdminPurchaseFormFacade {
  createEmptyForm(): PurchaseFormState {
    return {
      supplierId: null,
      notes: '',
      items: [this.createEmptyItem()]
    };
  }

  createEmptyItem(): PurchaseItemDraft {
    return {
      skuId: null,
      quantity: 1,
      unitCost: null
    };
  }

  /**
   * Valida el borrador de compra antes del POST real para asegurar que la recepcion administrativa
   * conserve proveedor valido, lineas consistentes y un solo registro por SKU en cada documento.
   */
  buildSubmission(form: PurchaseFormState): PurchaseSubmissionResult {
    const supplierId = form.supplierId;
    if (!supplierId || supplierId <= 0) {
      return { ok: false, message: 'Selecciona un proveedor valido.' };
    }

    const normalizedItems = form.items
      .map((item) => ({
        skuId: item.skuId,
        quantity: item.quantity,
        unitCost: item.unitCost
      }))
      .filter((item) => item.skuId !== null || item.unitCost !== null || item.quantity !== 1);

    if (normalizedItems.length === 0) {
      return { ok: false, message: 'Agrega al menos un item a la compra.' };
    }

    for (const item of normalizedItems) {
      if (!item.skuId || item.skuId <= 0) {
        return { ok: false, message: 'Cada item necesita un SKU valido.' };
      }

      if (!item.quantity || !Number.isInteger(item.quantity) || item.quantity <= 0) {
        return { ok: false, message: 'Cada item necesita una cantidad entera mayor a 0.' };
      }

      if (item.unitCost === null || !Number.isFinite(item.unitCost) || item.unitCost < 0) {
        return { ok: false, message: 'Cada item necesita un costo unitario mayor o igual a 0.' };
      }
    }

    const duplicatedSkuId = this.findDuplicatedSkuId(normalizedItems);
    if (duplicatedSkuId !== null) {
      return {
        ok: false,
        message: 'No repitas el mismo SKU dentro de una compra. Combina cantidades en una sola linea.'
      };
    }

    return {
      ok: true,
      payload: {
        supplierId,
        notes: this.optionalText(form.notes),
        items: normalizedItems as Array<{ skuId: number; quantity: number; unitCost: number }>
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
