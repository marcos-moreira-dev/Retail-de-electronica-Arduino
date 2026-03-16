import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminPurchaseDetail, AdminPurchaseStatus } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import {
  formatAdminMovementType,
  formatAdminPurchaseStatus,
  parseMoney
} from '../../shared/utils/admin-format.utils';

@Component({
  selector: 'app-admin-purchase-detail-page',
  imports: [CommonModule, CurrencyPipe, DatePipe, FormsModule, RouterLink],
  template: `
    <section class="admin-page">
      <div class="admin-grid" *ngIf="loading">
        <article class="admin-panel">
          <h1 class="admin-title">Cargando compra...</h1>
          <p class="admin-copy">Estamos reuniendo la informacion de la compra.</p>
        </article>
      </div>

      <div class="admin-grid" *ngIf="!loading && errorMessage">
        <article class="admin-panel" style="border-color: rgba(220, 38, 38, 0.22);">
          <h1 class="admin-title">No se pudo abrir la compra</h1>
          <p class="admin-copy">{{ errorMessage }}</p>
          <div style="margin-top:18px;">
            <a class="admin-button admin-button--secondary" routerLink="/compras">Volver</a>
          </div>
        </article>
      </div>

      <div class="admin-grid admin-grid-2" *ngIf="!loading && purchase">
        <article class="admin-panel">
          <span class="admin-badge">{{ purchaseStatusLabel(purchase.status) }}</span>
          <h1 class="admin-title" style="margin-top:18px;">Compra #{{ purchase.id }}</h1>
          <p class="admin-copy">
            Proveedor {{ purchase.supplier.name }} · Actualizada {{ purchase.updatedAt | date: 'medium' }}
          </p>

          <div class="admin-grid admin-grid-2" style="margin-top:20px;">
            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Proveedor</strong>
              <p class="admin-copy" style="margin-top:10px;">
                {{ purchase.supplier.name }}<br />
                {{ purchase.supplier.phone || 'Sin telefono' }}
              </p>
            </div>
            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Creada por</strong>
              <p class="admin-copy" style="margin-top:10px;">
                {{ purchase.createdBy.name }}<br />
                {{ purchase.createdBy.username }} · {{ purchase.createdBy.role.name }}
              </p>
            </div>
          </div>

          <div class="admin-panel" style="background: var(--admin-surface-alt); margin-top:20px;">
            <strong>Notas</strong>
            <p class="admin-copy" style="margin-top:10px;">{{ purchase.notes || 'Sin notas operativas.' }}</p>
          </div>
        </article>

        <aside class="admin-grid" style="align-content:start;">
          <article class="admin-panel">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Cambiar estado</h2>
            <label style="display:block;margin-bottom:14px;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Nuevo estado</span>
              <select
                [(ngModel)]="nextStatus"
                name="nextStatus"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
              >
                <option *ngFor="let status of purchaseStatuses" [ngValue]="status">{{ purchaseStatusLabel(status) }}</option>
              </select>
            </label>

            <label style="display:block;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Razon</span>
              <textarea
                [(ngModel)]="reason"
                name="reason"
                rows="4"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;resize:vertical;"
              ></textarea>
            </label>

            <div *ngIf="actionMessage" class="admin-alert admin-alert--info" role="status" aria-live="polite" style="margin-top:12px;">
              {{ actionMessage }}
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px;">
              <button class="admin-button admin-button--primary" type="button" [disabled]="saving" (click)="saveStatus()">
                {{ saving ? 'Guardando...' : 'Guardar estado' }}
              </button>
              <a class="admin-button admin-button--secondary" routerLink="/compras">Volver</a>
            </div>
          </article>

          <article class="admin-panel">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Items</h2>
            <div class="admin-grid">
              <article class="admin-panel" style="background: var(--admin-surface-alt);" *ngFor="let item of purchase.items">
                <strong>{{ item.sku.product.name }}</strong>
                <p class="admin-copy" style="margin-top:10px;">
                  {{ item.sku.skuCode }} · {{ item.sku.product.category.name }}<br />
                  Cantidad {{ item.quantity }}
                </p>
                <strong style="display:block;margin-top:12px;">{{ money(item.unitCost) | currency: 'USD' }}</strong>
              </article>
            </div>
          </article>

          <article class="admin-panel" *ngIf="purchase.movements.length > 0">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Movimientos generados</h2>
            <div class="admin-grid">
              <div *ngFor="let movement of purchase.movements" class="admin-copy">
                {{ movement.id }} · {{ movementTypeLabel(movement.type) }} · SKU {{ movement.skuId }} · {{ movement.quantity }}
              </div>
            </div>
          </article>
        </aside>
      </div>
    </section>
  `
})
export class AdminPurchaseDetailPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);

  protected readonly purchaseStatuses: AdminPurchaseStatus[] = ['REGISTRADA', 'RECIBIDA', 'ANULADA'];

  protected purchase: AdminPurchaseDetail | null = null;
  protected loading = true;
  protected saving = false;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;
  protected nextStatus: AdminPurchaseStatus = 'REGISTRADA';
  protected reason = '';

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected purchaseStatusLabel(status: AdminPurchaseStatus): string {
    return formatAdminPurchaseStatus(status);
  }

  protected movementTypeLabel(type: AdminPurchaseDetail['movements'][number]['type']): string {
    return formatAdminMovementType(type);
  }

  protected money(value: string): number {
    return parseMoney(value);
  }

  protected async saveStatus(): Promise<void> {
    if (!this.purchase) {
      return;
    }

    this.saving = true;
    this.actionMessage = null;

    try {
      this.purchase = await firstValueFrom(
        this.api.updatePurchaseStatus(this.purchase.id, {
          status: this.nextStatus,
          reason: this.reason.trim() || undefined
        })
      );
      this.nextStatus = this.purchase.status;
      this.reason = '';
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo cambiar el estado de la compra.');
    } finally {
      this.saving = false;
    }
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const id = Number(this.route.snapshot.paramMap.get('id'));
      if (!Number.isFinite(id) || id <= 0) {
        throw new Error('El id de la compra no es valido.');
      }

      this.purchase = await firstValueFrom(this.api.getPurchase(id));
      this.nextStatus = this.purchase.status;
    } catch (error) {
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar la compra.');
    } finally {
      this.loading = false;
    }
  }
}
