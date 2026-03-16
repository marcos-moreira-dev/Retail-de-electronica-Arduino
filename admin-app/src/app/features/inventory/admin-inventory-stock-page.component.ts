import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import {
  AdminInventoryReasonCode,
  AdminInventoryStockItem
} from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminSessionService } from '../../core/auth/admin-session.service';
import { buildAdminIdempotencyKey } from '../../shared/utils/admin-idempotency.util';
import { parseMoney } from '../../shared/utils/admin-format.utils';

type AdjustmentFormState = {
  skuId: number | null;
  quantity: number | null;
  reasonCode: AdminInventoryReasonCode;
  reason: string;
};

@Component({
  selector: 'app-admin-inventory-stock-page',
  imports: [CommonModule, CurrencyPipe, FormsModule],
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
      min-height: 100px;
      resize: vertical;
    }
  `,
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap:24px;">
        <div>
          <h1 class="admin-title">Inventario / Stock</h1>
          <p class="admin-copy">
            Stock real derivado de movimientos, con foco en minimos y disponibilidad operativa.
          </p>
        </div>

        <article class="admin-panel" *ngIf="canAdjustInventory(); else readOnlyAdjustment">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">Registrar ajuste manual</h2>
              <p class="admin-copy" style="margin:0;">
                Usa este formulario para cuadrar conteo fisico, merma o regularizacion puntual.
              </p>
            </div>
            <span class="admin-badge">Movimiento AJUSTE</span>
          </div>

          <form class="admin-form-grid admin-form-grid--2" style="margin-top:18px;" (ngSubmit)="saveAdjustment()">
            <label class="admin-field">
              <span>SKU</span>
              <select [(ngModel)]="adjustmentForm.skuId" name="adjustmentSkuId">
                <option [ngValue]="null">Selecciona un SKU</option>
                <option *ngFor="let item of adjustmentOptions" [ngValue]="item.skuId">
                  {{ item.skuCode }} - {{ item.product.name }} (stock {{ item.stock }})
                </option>
              </select>
            </label>

            <label class="admin-field">
              <span>Cantidad de ajuste</span>
              <input
                [(ngModel)]="adjustmentForm.quantity"
                name="adjustmentQuantity"
                type="number"
                step="1"
                placeholder="-2 o 5"
              />
            </label>

            <label class="admin-field">
              <span>Codigo de motivo</span>
              <select [(ngModel)]="adjustmentForm.reasonCode" name="adjustmentReasonCode">
                <option *ngFor="let code of reasonCodes" [ngValue]="code">{{ code }}</option>
              </select>
            </label>

            <label class="admin-field admin-field--full">
              <span>Motivo libre</span>
              <textarea
                [(ngModel)]="adjustmentForm.reason"
                name="adjustmentReason"
                placeholder="Conteo fisico, dano, regularizacion o comentario operativo"
              ></textarea>
            </label>

            <div class="admin-panel" style="background:var(--admin-surface-alt);" *ngIf="selectedAdjustmentItem() as selected">
              <strong>{{ selected.product.name }}</strong>
              <p class="admin-copy" style="margin-top:10px;">
                SKU {{ selected.skuCode }} · stock actual {{ selected.stock }} · minimo {{ selected.minStock }}
              </p>
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
              <button
                class="admin-button admin-button--primary"
                type="submit"
                [disabled]="savingAdjustment || adjustmentOptions.length === 0"
              >
                {{ savingAdjustment ? 'Guardando...' : 'Registrar ajuste' }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetAdjustmentForm()">
                Limpiar
              </button>
            </div>
          </form>

          <p class="admin-copy" style="margin-top:16px;" *ngIf="adjustmentOptions.length === 0">
            No hay SKUs disponibles para ajustar.
          </p>
        </article>

        <ng-template #readOnlyAdjustment>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">Modo consulta</h2>
            <p class="admin-copy" style="margin:0;">
              Solo ADMIN y BODEGA pueden registrar ajustes manuales de inventario.
            </p>
          </article>
        </ng-template>

        <form class="admin-panel" (ngSubmit)="applyFilters()" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;">
          <label style="flex:1 1 320px;">
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Buscar</span>
            <input
              [(ngModel)]="searchTerm"
              name="searchTerm"
              placeholder="SKU, producto o categoria..."
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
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
                <th>SKU</th>
                <th>Producto</th>
                <th>Categoria</th>
                <th>Stock</th>
                <th>Minimo</th>
                <th>Precio ref.</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of items">
                <td>
                  <strong style="font-family:var(--font-mono);">{{ item.skuCode }}</strong>
                  <div class="admin-copy">{{ item.brand || 'Sin marca' }}</div>
                </td>
                <td>{{ item.product.name }}</td>
                <td>{{ item.product.category.name }}</td>
                <td>
                  <strong [style.color]="item.belowMinStock ? 'var(--admin-danger)' : 'inherit'">
                    {{ item.stock }}
                  </strong>
                </td>
                <td>{{ item.minStock }}</td>
                <td>{{ money(item.referencePrice) | currency: 'USD' }}</td>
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
              {{ loading ? 'Cargando stock...' : 'No hay SKUs para esos filtros.' }}
            </h2>
            <p class="admin-copy">Cuando existan SKUs activos, apareceran aqui.</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Consolida el stock visible y el ajuste manual usando un estado inicial coherente con la
 * carga asincrona para evitar errores de expresion cambiada en el primer render.
 */
export class AdminInventoryStockPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly session = inject(AdminSessionService);
  protected readonly reasonCodes: AdminInventoryReasonCode[] = [
    'AJUSTE_MANUAL',
    'OTRO',
    'DEVOLUCION_CLIENTE',
    'RECEPCION_COMPRA',
    'CIERRE_VENTA'
  ];

  protected items: AdminInventoryStockItem[] = [];
  protected adjustmentOptions: AdminInventoryStockItem[] = [];
  protected adjustmentForm: AdjustmentFormState = this.createEmptyAdjustmentForm();
  protected searchTerm = '';
  protected loading = true;
  protected savingAdjustment = false;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;
  protected page = 1;
  protected totalPages = 1;
  protected adjustmentRequestKey: string | null = null;

  /**
   * Inicia el listado y las opciones de ajuste en paralelo para que la consulta principal de stock
   * no dependa del preload del formulario manual.
   */
  async ngOnInit(): Promise<void> {
    await Promise.allSettled([this.loadAdjustmentOptions(), this.load()]);
  }

  protected canAdjustInventory(): boolean {
    return this.session.hasAnyRole(['ADMIN', 'BODEGA']);
  }

  protected async applyFilters(): Promise<void> {
    this.page = 1;
    await this.load();
  }

  protected async resetFilters(): Promise<void> {
    this.searchTerm = '';
    this.page = 1;
    await this.load();
  }

  protected async goToPage(page: number): Promise<void> {
    this.page = page;
    await this.load();
  }

  protected money(value: string | null): number {
    return parseMoney(value);
  }

  protected selectedAdjustmentItem(): AdminInventoryStockItem | undefined {
    return this.adjustmentOptions.find((item) => item.skuId === this.adjustmentForm.skuId);
  }

  protected resetAdjustmentForm(): void {
    this.adjustmentForm = this.createEmptyAdjustmentForm();
    this.adjustmentRequestKey = null;
  }

  protected async saveAdjustment(): Promise<void> {
    const skuId = this.adjustmentForm.skuId;
    const quantity = this.adjustmentForm.quantity;

    if (!skuId || skuId <= 0) {
      this.actionMessage = 'Selecciona un SKU valido para el ajuste.';
      return;
    }

    if (!quantity || !Number.isInteger(quantity) || quantity === 0) {
      this.actionMessage = 'La cantidad del ajuste debe ser un entero distinto de 0.';
      return;
    }

    this.savingAdjustment = true;
    this.actionMessage = null;
    this.adjustmentRequestKey ??= buildAdminIdempotencyKey('inventory-adjustment');

    try {
      await firstValueFrom(
        this.api.createInventoryAdjustment({
          skuId,
          quantity,
          reasonCode: this.adjustmentForm.reasonCode,
          reason: this.optionalText(this.adjustmentForm.reason)
        }, {
          idempotencyKey: this.adjustmentRequestKey
        })
      );
      this.actionMessage = 'Ajuste manual registrado correctamente.';
      this.resetAdjustmentForm();
      await this.loadAdjustmentOptions();
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo registrar el ajuste.');
    } finally {
      this.savingAdjustment = false;
    }
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const response = await firstValueFrom(
        this.api.listInventoryStock({
          q: this.searchTerm.trim() || undefined,
          page: this.page,
          size: 10,
          sort: 'skuCode',
          order: 'asc'
        })
      );
      this.items = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
    } catch (error) {
      this.items = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar el stock.');
    } finally {
      this.loading = false;
    }
  }

  /**
   * Precarga solo el lote maximo soportado por la API para el combo de ajustes y evita que un
   * error de validacion por paginacion deje toda la pantalla esperando indefinidamente.
   */
  private async loadAdjustmentOptions(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.api.listInventoryStock({
          page: 1,
          size: 100,
          sort: 'skuCode',
          order: 'asc'
        })
      );
      this.adjustmentOptions = response.items;
    } catch {
      this.adjustmentOptions = [];
    }
  }

  private createEmptyAdjustmentForm(): AdjustmentFormState {
    return {
      skuId: null,
      quantity: null,
      reasonCode: 'AJUSTE_MANUAL',
      reason: ''
    };
  }

  private optionalText(value: string): string | undefined {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }
}
