import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminSaleReturnDetail } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import {
  formatAdminMovementType,
  formatAdminReturnCondition,
  formatAdminReturnReasonCode,
  formatAdminSaleStatus
} from '../../shared/utils/admin-format.utils';

@Component({
  selector: 'app-admin-return-detail-page',
  imports: [CommonModule, DatePipe, RouterLink],
  template: `
    <section class="admin-page">
      <div class="admin-grid" *ngIf="loading">
        <article class="admin-panel">
          <h1 class="admin-title">Cargando devolucion...</h1>
          <p class="admin-copy">Estamos reuniendo la trazabilidad de postventa.</p>
        </article>
      </div>

      <div class="admin-grid" *ngIf="!loading && errorMessage">
        <article class="admin-panel" style="border-color: rgba(220, 38, 38, 0.22);">
          <h1 class="admin-title">No se pudo abrir la devolucion</h1>
          <p class="admin-copy">{{ errorMessage }}</p>
          <div style="margin-top:18px;display:flex;gap:12px;flex-wrap:wrap;">
            <a class="admin-button admin-button--secondary" [routerLink]="saleBackLink()">Volver a la venta</a>
            <a class="admin-button admin-button--secondary" routerLink="/ventas">Ir a ventas</a>
          </div>
        </article>
      </div>

      <div class="admin-grid admin-grid-2" *ngIf="!loading && productReturn">
        <article class="admin-panel">
          <span class="admin-badge">{{ returnReasonLabel(productReturn.reasonCode) }}</span>
          <h1 class="admin-title" style="margin-top:18px;">Devolucion #{{ productReturn.id }}</h1>
          <p class="admin-copy">
            Registrada {{ productReturn.createdAt | date: 'medium' }} sobre venta #{{ productReturn.sale.id }}
          </p>

          <div class="admin-grid admin-grid-2" style="margin-top:20px;">
            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Venta origen</strong>
              <p class="admin-copy" style="margin-top:10px;">
                Venta #{{ productReturn.sale.id }}<br />
                Estado {{ saleStatusLabel(productReturn.sale.status) }}
              </p>
            </div>

            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Registrada por</strong>
              <p class="admin-copy" style="margin-top:10px;">
                {{ productReturn.createdBy.name }}<br />
                {{ productReturn.createdBy.username }} / {{ productReturn.createdBy.role.name }}
              </p>
            </div>
          </div>

          <div class="admin-panel" style="background: var(--admin-surface-alt); margin-top:20px;">
            <strong>Motivo libre</strong>
            <p class="admin-copy" style="margin-top:10px;">
              {{ productReturn.reason || 'Sin detalle adicional.' }}
            </p>
          </div>

          <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px;">
            <a class="admin-button admin-button--secondary" [routerLink]="saleBackLink()">Volver a la venta</a>
            <a class="admin-button admin-button--secondary" routerLink="/ventas">Listado de ventas</a>
          </div>
        </article>

        <aside class="admin-grid" style="align-content:start;">
          <article class="admin-panel">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Resumen</h2>
            <div class="admin-grid admin-grid-3">
              <div class="admin-panel" style="background: var(--admin-surface-alt);">
                <strong>Lineas</strong>
                <p class="admin-copy" style="margin-top:10px;">{{ productReturn.items.length }}</p>
              </div>

              <div class="admin-panel" style="background: var(--admin-surface-alt);">
                <strong>Unidades</strong>
                <p class="admin-copy" style="margin-top:10px;">{{ returnedUnits() }}</p>
              </div>

              <div class="admin-panel" style="background: var(--admin-surface-alt);">
                <strong>Movimientos</strong>
                <p class="admin-copy" style="margin-top:10px;">{{ productReturn.movements.length }}</p>
              </div>
            </div>
          </article>
        </aside>

        <article class="admin-panel">
          <h2 style="margin:0 0 14px;font-family:var(--font-display);">Items devueltos</h2>
          <div class="admin-grid">
            <article class="admin-panel" style="background: var(--admin-surface-alt);" *ngFor="let item of productReturn.items">
              <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
                <div>
                  <strong>{{ item.sku.product.name }}</strong>
                  <p class="admin-copy" style="margin-top:10px;">
                    {{ item.sku.skuCode }} / {{ item.sku.product.category.name }}<br />
                    Condicion {{ returnConditionLabel(item.condition) }}
                  </p>
                </div>
                <span class="admin-badge">x{{ item.quantity }}</span>
              </div>
            </article>
          </div>
        </article>

        <article class="admin-panel">
          <h2 style="margin:0 0 14px;font-family:var(--font-display);">Movimientos generados</h2>
          <div class="admin-grid" *ngIf="productReturn.movements.length > 0; else noMovements">
            <article class="admin-panel" style="background: var(--admin-surface-alt);" *ngFor="let movement of productReturn.movements">
              <strong>{{ movementTypeLabel(movement.type) }}</strong>
              <p class="admin-copy" style="margin-top:10px;">
                SKU {{ movement.skuId }} / Cantidad {{ movement.quantity }}<br />
                {{ movement.reasonCode }}<br />
                {{ movement.reason || 'Sin detalle adicional' }}
              </p>
            </article>
          </div>

          <ng-template #noMovements>
            <p class="admin-copy">La devolucion no reporta movimientos de inventario.</p>
          </ng-template>
        </article>
      </div>
    </section>
  `
})
export class AdminReturnDetailPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);

  protected productReturn: AdminSaleReturnDetail | null = null;
  protected loading = true;
  protected errorMessage: string | null = null;

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected saleStatusLabel(status: AdminSaleReturnDetail['sale']['status']): string {
    return formatAdminSaleStatus(status);
  }

  protected returnReasonLabel(reasonCode: NonNullable<AdminSaleReturnDetail['reasonCode']>): string {
    return formatAdminReturnReasonCode(reasonCode);
  }

  protected returnConditionLabel(condition: AdminSaleReturnDetail['items'][number]['condition']): string {
    return formatAdminReturnCondition(condition);
  }

  protected movementTypeLabel(type: AdminSaleReturnDetail['movements'][number]['type']): string {
    return formatAdminMovementType(type);
  }

  protected returnedUnits(): number {
    return this.productReturn?.items.reduce((total, item) => total + item.quantity, 0) ?? 0;
  }

  protected saleBackLink(): Array<string | number> {
    const routeSaleId = Number(this.route.snapshot.paramMap.get('saleId'));
    const saleId = this.productReturn?.sale.id ?? (Number.isFinite(routeSaleId) ? routeSaleId : 0);
    return saleId > 0 ? ['/ventas', saleId] : ['/ventas'];
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const returnId = Number(this.route.snapshot.paramMap.get('returnId'));
      if (!Number.isFinite(returnId) || returnId <= 0) {
        throw new Error('El id de la devolucion no es valido.');
      }

      this.productReturn = await firstValueFrom(this.api.getReturn(returnId));
    } catch (error) {
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar la devolucion.');
    } finally {
      this.loading = false;
    }
  }
}
