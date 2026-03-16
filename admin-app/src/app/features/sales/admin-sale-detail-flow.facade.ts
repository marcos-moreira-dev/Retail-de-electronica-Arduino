import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import {
  AdminPaymentMethod,
  AdminReturnReasonCode,
  AdminSaleDetail,
  AdminSaleReturnListItem,
} from '../../core/api/admin-api.models';
import { buildAdminIdempotencyKey } from '../../shared/utils/admin-idempotency.util';
import {
  AdminSaleDetailFacade,
  SaleReturnDraftLine,
} from './admin-sale-detail.facade';

type SaleDetailResult =
  | { ok: true; sale: AdminSaleDetail; requestKey?: string | null }
  | { ok: false; message: string; requestKey?: string | null };

type SaleReturnResult =
  | { ok: true; sale: AdminSaleDetail; saleReturns: AdminSaleReturnListItem[]; requestKey?: string | null }
  | { ok: false; message: string; requestKey?: string | null };

@Injectable({ providedIn: 'root' })
/**
 * Separa la secuencia de API del detalle de venta para que pagos, devoluciones y recargas de la
 * vista no dependan de lógica imperativa repetida dentro del componente principal.
 */
export class AdminSaleDetailFlowFacade {
  private readonly api = inject(AdminApiService);
  private readonly saleDetailFacade = inject(AdminSaleDetailFacade);

  async loadSale(id: number): Promise<AdminSaleDetail> {
    return firstValueFrom(this.api.getSale(id));
  }

  async loadReturns(saleId: number): Promise<AdminSaleReturnListItem[]> {
    const response = await firstValueFrom(
      this.api.listSaleReturns({
        saleId,
        page: 1,
        size: 100,
        sort: 'createdAt',
        order: 'desc',
      }),
    );

    return response.items;
  }

  async saveStatus(
    sale: AdminSaleDetail,
    nextStatus: AdminSaleDetail['status'],
    reason: string,
  ): Promise<AdminSaleDetail> {
    return firstValueFrom(
      this.api.updateSaleStatus(
        sale.id,
        this.saleDetailFacade.buildStatusUpdatePayload(nextStatus, reason),
      ),
    );
  }

  async addPayment(
    sale: AdminSaleDetail,
    paymentMethod: AdminPaymentMethod,
    paymentAmount: number,
    paymentReference: string,
    currentRequestKey: string | null,
  ): Promise<SaleDetailResult> {
    const paymentPayload = this.saleDetailFacade.buildPaymentPayload(
      paymentMethod,
      paymentAmount,
      paymentReference,
    );
    if (!paymentPayload.ok) {
      return { ok: false, message: paymentPayload.message, requestKey: currentRequestKey };
    }

    const requestKey = currentRequestKey ?? buildAdminIdempotencyKey('sale-payment');
    const updatedSale = await firstValueFrom(
      this.api.addSalePayment(sale.id, paymentPayload.payload, {
        idempotencyKey: requestKey,
      }),
    );

    return { ok: true, sale: updatedSale, requestKey: null };
  }

  async createReturn(
    sale: AdminSaleDetail,
    saleReturns: AdminSaleReturnListItem[],
    draft: Record<number, SaleReturnDraftLine>,
    reasonCode: AdminReturnReasonCode,
    reason: string,
    currentRequestKey: string | null,
  ): Promise<SaleReturnResult> {
    const returnPayload = this.saleDetailFacade.buildReturnPayload(
      sale,
      saleReturns,
      draft,
      reasonCode,
      reason,
    );
    if (!returnPayload.ok) {
      return { ok: false, message: returnPayload.message, requestKey: currentRequestKey };
    }

    const requestKey = currentRequestKey ?? buildAdminIdempotencyKey('sale-return');

    await firstValueFrom(
      this.api.createSaleReturn(sale.id, returnPayload.payload, {
        idempotencyKey: requestKey,
      }),
    );

    const [updatedSale, updatedReturns] = await Promise.all([
      firstValueFrom(this.api.getSale(sale.id)),
      this.loadReturns(sale.id),
    ]);

    return {
      ok: true,
      sale: updatedSale,
      saleReturns: updatedReturns,
      requestKey: null,
    };
  }
}
