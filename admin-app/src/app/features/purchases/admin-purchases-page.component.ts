import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import {
  AdminPurchaseListItem,
  AdminPurchaseStatus,
  AdminSku,
  AdminSupplier
} from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminSessionService } from '../../core/auth/admin-session.service';
import { formatAdminPurchaseStatus } from '../../shared/utils/admin-format.utils';
import { buildAdminIdempotencyKey } from '../../shared/utils/admin-idempotency.util';
import { AdminPurchaseFormFacade, PurchaseFormState } from './admin-purchase-form.facade';

@Component({
  selector: 'app-admin-purchases-page',
  imports: [CommonModule, DatePipe, FormsModule, RouterLink],
  styles: `
    .admin-form-grid {
      display: grid;
      gap: 16px;
    }

    .admin-form-grid--2 {
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    }

    .admin-field {
      display: grid;
      gap: 8px;
    }

    .admin-field--full {
      grid-column: 1 / -1;
    }

    .admin-field input,
    .admin-field textarea,
    .admin-field select {
      width: 100%;
      padding: 13px 15px;
      border: 1px solid var(--admin-border);
      border-radius: 12px;
      background: var(--admin-surface);
    }

    .admin-field textarea {
      min-height: 96px;
      resize: vertical;
    }
  `,
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap:24px;">
        <div>
          <h1 class="admin-title">Compras</h1>
          <p class="admin-copy">
            Compras reales con estado, proveedor y detalle de recepcion.
          </p>
        </div>

        <article class="admin-panel" *ngIf="canCreatePurchases(); else readOnlyPurchaseForm">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">Registrar compra</h2>
              <p class="admin-copy" style="margin:0;">
                Genera una compra real con proveedor, observacion operativa y lineas de SKU.
              </p>
            </div>
            <span class="admin-badge">Estado inicial REGISTRADA</span>
          </div>

          <form class="admin-form-grid" style="margin-top:18px;" (ngSubmit)="savePurchase()">
            <div class="admin-form-grid admin-form-grid--2">
              <label class="admin-field">
                <span>Proveedor</span>
                <select [(ngModel)]="purchaseForm.supplierId" name="purchaseSupplierId">
                  <option [ngValue]="null">Selecciona un proveedor</option>
                  <option *ngFor="let supplier of supplierOptions" [ngValue]="supplier.id">
                    {{ supplier.name }}
                  </option>
                </select>
              </label>

              <label class="admin-field admin-field--full">
                <span>Notas</span>
                <textarea
                  [(ngModel)]="purchaseForm.notes"
                  name="purchaseNotes"
                  placeholder="Observacion de compra, reabastecimiento o condicion comercial"
                ></textarea>
              </label>
            </div>

            <div class="admin-grid" style="gap:14px;">
              <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;">
                <strong>Items de compra</strong>
                <button class="admin-button admin-button--secondary" type="button" (click)="addPurchaseItem()">
                  Agregar item
                </button>
              </div>

              <article class="admin-panel" style="background:var(--admin-surface-alt);" *ngFor="let item of purchaseForm.items; let index = index">
                <div class="admin-form-grid admin-form-grid--2">
                  <label class="admin-field admin-field--full">
                    <span>SKU</span>
                    <select [(ngModel)]="item.skuId" [name]="'purchaseSkuId' + index">
                      <option [ngValue]="null">Selecciona un SKU</option>
                      <option *ngFor="let sku of skuOptions" [ngValue]="sku.id">
                        {{ sku.skuCode }} - {{ sku.product.name }}
                      </option>
                    </select>
                  </label>

                  <label class="admin-field">
                    <span>Cantidad</span>
                    <input [(ngModel)]="item.quantity" [name]="'purchaseQuantity' + index" type="number" min="1" step="1" />
                  </label>

                  <label class="admin-field">
                    <span>Costo unitario</span>
                    <input [(ngModel)]="item.unitCost" [name]="'purchaseUnitCost' + index" type="number" min="0" step="0.01" />
                  </label>
                </div>

                <div style="display:flex;justify-content:flex-end;margin-top:14px;">
                  <button
                    class="admin-button admin-button--secondary"
                    type="button"
                    [disabled]="purchaseForm.items.length <= 1"
                    (click)="removePurchaseItem(index)"
                  >
                    Quitar item
                  </button>
                </div>
              </article>
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
              <button
                class="admin-button admin-button--primary"
                type="submit"
                [disabled]="savingPurchase || supplierOptions.length === 0 || skuOptions.length === 0"
              >
                {{ savingPurchase ? 'Guardando...' : 'Registrar compra' }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetPurchaseForm()">
                Limpiar
              </button>
            </div>
          </form>

          <p class="admin-copy" style="margin-top:16px;" *ngIf="supplierOptions.length === 0 || skuOptions.length === 0">
            Necesitas proveedores y SKUs activos para registrar compras desde esta pantalla.
          </p>
        </article>

        <ng-template #readOnlyPurchaseForm>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">Modo consulta</h2>
            <p class="admin-copy" style="margin:0;">
              Solo ADMIN y BODEGA pueden registrar compras nuevas.
            </p>
          </article>
        </ng-template>

        <form class="admin-panel" (ngSubmit)="applyFilters()" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;">
          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Estado</span>
            <select
              [(ngModel)]="selectedStatus"
              name="selectedStatus"
              style="padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            >
              <option [ngValue]="null">Todos</option>
              <option *ngFor="let status of purchaseStatuses" [ngValue]="status">{{ purchaseStatusLabel(status) }}</option>
            </select>
          </label>
          <button class="admin-button admin-button--primary" type="submit" [disabled]="loading">Aplicar</button>
          <button class="admin-button admin-button--secondary" type="button" (click)="resetFilters()">Limpiar</button>
        </form>

        <div *ngIf="errorMessage" class="admin-panel" style="border-color: rgba(220, 38, 38, 0.22); color: var(--admin-danger);">
          {{ errorMessage }}
        </div>

        <div *ngIf="actionMessage" class="admin-panel" style="border-color: rgba(15, 118, 110, 0.22); color: var(--admin-brand);">
          {{ actionMessage }}
        </div>

        <article class="admin-panel" *ngIf="items.length > 0; else emptyState">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Compra</th>
                <th>Proveedor</th>
                <th>Estado</th>
                <th>Items</th>
                <th>Actualizado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of items">
                <td>
                  <strong>#{{ item.id }}</strong>
                  <div class="admin-copy">{{ item.notes || 'Sin nota' }}</div>
                </td>
                <td>{{ item.supplier.name }}</td>
                <td>{{ purchaseStatusLabel(item.status) }}</td>
                <td>{{ item.items.length }}</td>
                <td>{{ item.updatedAt | date: 'short' }}</td>
                <td>
                  <a class="admin-button admin-button--secondary" [routerLink]="['/compras', item.id]">Abrir</a>
                </td>
              </tr>
            </tbody>
          </table>

          <div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:18px;">
            <button class="admin-button admin-button--secondary" type="button" [disabled]="page <= 1 || loading" (click)="goToPage(page - 1)">
              Pagina anterior
            </button>
            <span class="admin-badge">Pagina {{ page }} de {{ totalPages }}</span>
            <button class="admin-button admin-button--secondary" type="button" [disabled]="page >= totalPages || loading" (click)="goToPage(page + 1)">
              Siguiente pagina
            </button>
          </div>
        </article>

        <ng-template #emptyState>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">
              {{ loading ? 'Cargando compras...' : 'No hay compras para esos filtros.' }}
            </h2>
            <p class="admin-copy">Cuando existan compras registradas, apareceran aqui.</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Gestiona la lista y el alta manual de compras manteniendo un estado inicial de carga coherente
 * con la primera consulta al backend para evitar vacios falsos en el arranque de la pantalla.
 */
export class AdminPurchasesPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly purchaseFormFacade = inject(AdminPurchaseFormFacade);

  protected readonly session = inject(AdminSessionService);
  protected readonly purchaseStatuses: AdminPurchaseStatus[] = ['REGISTRADA', 'RECIBIDA', 'ANULADA'];

  protected items: AdminPurchaseListItem[] = [];
  protected supplierOptions: AdminSupplier[] = [];
  protected skuOptions: AdminSku[] = [];
  protected purchaseForm: PurchaseFormState = this.purchaseFormFacade.createEmptyForm();
  protected selectedStatus: AdminPurchaseStatus | null = null;
  protected loading = true;
  protected savingPurchase = false;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;
  protected page = 1;
  protected totalPages = 1;
  protected purchaseRequestKey: string | null = null;

  /**
   * Levanta el listado operativo y las opciones del formulario en paralelo para que los proveedores
   * o SKUs auxiliares no congelen la bandeja principal de compras.
   */
  async ngOnInit(): Promise<void> {
    await Promise.allSettled([this.loadFormOptions(), this.load()]);
  }

  protected canCreatePurchases(): boolean {
    return this.session.hasAnyRole(['ADMIN', 'BODEGA']);
  }

  protected async applyFilters(): Promise<void> {
    this.page = 1;
    await this.load();
  }

  protected async resetFilters(): Promise<void> {
    this.selectedStatus = null;
    this.page = 1;
    await this.load();
  }

  protected async goToPage(page: number): Promise<void> {
    this.page = page;
    await this.load();
  }

  protected purchaseStatusLabel(status: AdminPurchaseStatus): string {
    return formatAdminPurchaseStatus(status);
  }

  protected addPurchaseItem(): void {
    this.purchaseForm.items = [...this.purchaseForm.items, this.purchaseFormFacade.createEmptyItem()];
  }

  protected removePurchaseItem(index: number): void {
    this.purchaseForm.items = this.purchaseForm.items.filter((_, currentIndex) => currentIndex !== index);
  }

  protected resetPurchaseForm(): void {
    this.purchaseForm = this.purchaseFormFacade.createEmptyForm();
    this.purchaseRequestKey = null;
  }

  protected async savePurchase(): Promise<void> {
    const submission = this.purchaseFormFacade.buildSubmission(this.purchaseForm);
    if (!submission.ok) {
      this.actionMessage = submission.message;
      return;
    }

    this.savingPurchase = true;
    this.actionMessage = null;
    this.purchaseRequestKey ??= buildAdminIdempotencyKey('purchase-create');

    try {
      const purchase = await firstValueFrom(
        this.api.createPurchase(submission.payload, {
          idempotencyKey: this.purchaseRequestKey
        })
      );
      this.actionMessage = `Compra #${purchase.id} registrada correctamente.`;
      this.resetPurchaseForm();
      this.page = 1;
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo registrar la compra.');
    } finally {
      this.savingPurchase = false;
    }
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const response = await firstValueFrom(
        this.api.listPurchases({
          status: this.selectedStatus,
          page: this.page,
          size: 10,
          sort: 'updatedAt',
          order: 'desc'
        })
      );
      this.items = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
    } catch (error) {
      this.items = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudieron cargar las compras.');
    } finally {
      this.loading = false;
    }
  }

  /**
   * Precarga proveedores y SKUs respetando el maximo valido de la API administrativa para evitar
   * respuestas 400 por tamanos de pagina fuera del contrato.
   */
  private async loadFormOptions(): Promise<void> {
    try {
      const [suppliers, skus] = await Promise.all([
        firstValueFrom(
          this.api.listSuppliers({
            page: 1,
            size: 100,
            sort: 'name',
            order: 'asc'
          })
        ),
        firstValueFrom(
          this.api.listSkus({
            active: true,
            page: 1,
            size: 100,
            sort: 'skuCode',
            order: 'asc'
          })
        )
      ]);

      this.supplierOptions = suppliers.items;
      this.skuOptions = skus.items;
    } catch {
      this.supplierOptions = [];
      this.skuOptions = [];
    }
  }
}
