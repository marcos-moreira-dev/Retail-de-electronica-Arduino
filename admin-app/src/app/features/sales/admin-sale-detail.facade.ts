import { Injectable } from '@angular/core';

import {
  AddAdminSalePaymentPayload,
  AdminPaymentMethod,
  AdminReturnCondition,
  AdminReturnReasonCode,
  AdminSaleDetail,
  AdminSaleReturnListItem,
  CreateAdminSaleReturnPayload,
  UpdateAdminSaleStatusPayload,
} from '../../core/api/admin-api.models';
import { parseMoney } from '../../shared/utils/admin-format.utils';

export type SaleReturnDraftLine = {
  quantity: number;
  condition: AdminReturnCondition;
};

type ValidationResult<T> =
  | { ok: true; payload: T }
  | { ok: false; message: string };

@Injectable({ providedIn: 'root' })
/**
 * Encapsula calculos monetarios, validacion de pagos y armado de devoluciones para que el detalle
 * de venta no cargue en el componente toda la semantica comercial y de postventa a la vez.
 */
export class AdminSaleDetailFacade {
  lineTotal(quantity: number, unitPrice: string, discount: string): number {
    return parseMoney(unitPrice) * quantity - parseMoney(discount);
  }

  money(value: string): number {
    return parseMoney(value);
  }

  itemsTotal(sale: AdminSaleDetail | null): number {
    if (!sale) {
      return 0;
    }

    return sale.items.reduce(
      (total, item) => total + this.lineTotal(item.quantity, item.unitPrice, item.discount),
      0,
    );
  }

  paidTotal(sale: AdminSaleDetail | null): number {
    if (!sale) {
      return 0;
    }

    return sale.payments.reduce(
      (total, payment) => total + parseMoney(payment.amount),
      0,
    );
  }

  balance(sale: AdminSaleDetail | null): number {
    return this.itemsTotal(sale) - this.paidTotal(sale);
  }

  canCreateReturns(sale: AdminSaleDetail | null): boolean {
    return sale?.status === 'CERRADA';
  }

  initializeReturnDraft(
    sale: AdminSaleDetail | null,
  ): Record<number, SaleReturnDraftLine> {
    return (sale?.items ?? []).reduce<Record<number, SaleReturnDraftLine>>(
      (accumulator, item) => {
        accumulator[item.skuId] = {
          quantity: 0,
          condition: 'NUEVO',
        };
        return accumulator;
      },
      {},
    );
  }

  returnedQty(
    saleReturns: AdminSaleReturnListItem[],
    skuId: number,
  ): number {
    return saleReturns.reduce((total, productReturn) => {
      const match = productReturn.items.find((item) => item.skuId === skuId);
      return total + (match?.quantity ?? 0);
    }, 0);
  }

  remainingReturnableQty(
    sale: AdminSaleDetail | null,
    saleReturns: AdminSaleReturnListItem[],
    skuId: number,
  ): number {
    const soldQty = sale?.items.find((item) => item.skuId === skuId)?.quantity ?? 0;
    return Math.max(soldQty - this.returnedQty(saleReturns, skuId), 0);
  }

  returnItemsSummary(
    sale: AdminSaleDetail | null,
    productReturn: AdminSaleReturnListItem,
  ): string {
    return productReturn.items
      .map((item) => {
        const saleItem = sale?.items.find((saleLine) => saleLine.skuId === item.skuId);
        const label = saleItem?.sku.product.name || `SKU ${item.skuId}`;
        return `${label} x${item.quantity} (${item.condition})`;
      })
      .join(' | ');
  }

  buildStatusUpdatePayload(
    nextStatus: AdminSaleDetail['status'],
    reason: string,
  ): UpdateAdminSaleStatusPayload {
    return {
      status: nextStatus,
      reason: this.optionalText(reason),
    };
  }

  buildPaymentPayload(
    method: AdminPaymentMethod,
    amount: number,
    reference: string,
  ): ValidationResult<AddAdminSalePaymentPayload> {
    if (!Number.isFinite(amount) || amount < 0) {
      return { ok: false, message: 'Ingresa un monto valido.' };
    }

    return {
      ok: true,
      payload: {
        method,
        amount,
        reference: this.optionalText(reference),
      },
    };
  }

  /**
   * Valida una devolucion contra el remanente por SKU para que la pantalla solo envíe al backend un
   * payload consistente con lo ya vendido y con lo que ya fue devuelto anteriormente.
   */
  buildReturnPayload(
    sale: AdminSaleDetail | null,
    saleReturns: AdminSaleReturnListItem[],
    draft: Record<number, SaleReturnDraftLine>,
    reasonCode: AdminReturnReasonCode,
    reason: string,
  ): ValidationResult<CreateAdminSaleReturnPayload> {
    if (!sale) {
      return { ok: false, message: 'No se pudo resolver la venta activa.' };
    }

    const items = sale.items
      .map((item) => ({
        skuId: item.skuId,
        quantity: draft[item.skuId]?.quantity ?? 0,
        condition: draft[item.skuId]?.condition ?? 'NUEVO',
      }))
      .filter((item) => item.quantity > 0);

    if (items.length === 0) {
      return {
        ok: false,
        message: 'Ingresa al menos una cantidad a devolver.',
      };
    }

    for (const item of items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        return {
          ok: false,
          message: 'Cada devolucion debe tener una cantidad entera mayor a 0.',
        };
      }

      const remaining = this.remainingReturnableQty(sale, saleReturns, item.skuId);
      if (item.quantity > remaining) {
        return {
          ok: false,
          message: `La devolucion para SKU ${item.skuId} supera el remanente permitido (${remaining}).`,
        };
      }
    }

    return {
      ok: true,
      payload: {
        reasonCode,
        reason: this.optionalText(reason),
        items,
      },
    };
  }

  private optionalText(value: string): string | undefined {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }
}
