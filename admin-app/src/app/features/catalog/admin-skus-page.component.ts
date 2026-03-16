import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminProduct, AdminSku } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminSessionService } from '../../core/auth/admin-session.service';
import { formatAdminBoolean, parseMoney } from '../../shared/utils/admin-format.utils';

type SkuFormState = {
  productId: number | null;
  skuCode: string;
  brand: string;
  version: string;
  isOriginal: boolean;
  voltage: string;
  referencePrice: number | null;
  minStock: number | null;
  published: boolean;
};

@Component({
  selector: 'app-admin-skus-page',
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
    .admin-field select {
      width: 100%;
      padding: 13px 15px;
      border: 1px solid var(--admin-border);
      border-radius: 12px;
      background: var(--admin-surface);
    }

    .admin-inline-check {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      font-weight: 600;
    }

    .admin-form-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
  `,
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap: 24px;">
        <div>
          <h1 class="admin-title">SKUs</h1>
          <p class="admin-copy">
            SKUs reales con foco en publicacion, precio de referencia y stock minimo.
          </p>
        </div>

        <article class="admin-panel" *ngIf="canManageSkus(); else readOnlyCatalog">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">
                {{ editingSkuId ? 'Editar SKU #' + editingSkuId : 'Registrar SKU' }}
              </h2>
              <p class="admin-copy" style="margin:0;">
                Registra la variante operativa con precio de referencia y stock minimo.
              </p>
            </div>
            <span class="admin-badge">{{ editingSkuId ? 'Guardar cambios' : 'Crear SKU' }}</span>
          </div>

          <form class="admin-form-grid admin-form-grid--2" style="margin-top:18px;" (ngSubmit)="saveSku()">
            <label class="admin-field">
              <span>Producto</span>
              <select [(ngModel)]="skuForm.productId" name="skuProductId">
                <option [ngValue]="null">Selecciona un producto</option>
                <option *ngFor="let product of productOptions" [ngValue]="product.id">
                  {{ product.name }}
                </option>
              </select>
            </label>

            <label class="admin-field">
              <span>Codigo SKU</span>
              <input [(ngModel)]="skuForm.skuCode" name="skuCode" placeholder="UNO-R3-STARTER" />
            </label>

            <label class="admin-field">
              <span>Marca</span>
              <input [(ngModel)]="skuForm.brand" name="skuBrand" placeholder="Arduino" />
            </label>

            <label class="admin-field">
              <span>Version</span>
              <input [(ngModel)]="skuForm.version" name="skuVersion" placeholder="R3" />
            </label>

            <label class="admin-field">
              <span>Voltaje</span>
              <input [(ngModel)]="skuForm.voltage" name="skuVoltage" placeholder="5V" />
            </label>

            <label class="admin-field">
              <span>Precio de referencia</span>
              <input [(ngModel)]="skuForm.referencePrice" name="skuReferencePrice" type="number" min="0" step="0.01" />
            </label>

            <label class="admin-field">
              <span>Stock minimo</span>
              <input [(ngModel)]="skuForm.minStock" name="skuMinStock" type="number" min="0" step="1" />
            </label>

            <div class="admin-grid" style="gap:10px;align-content:start;">
              <label class="admin-inline-check">
                <input [(ngModel)]="skuForm.isOriginal" name="skuIsOriginal" type="checkbox" />
                <span>Marcado como original</span>
              </label>
              <label class="admin-inline-check">
                <input [(ngModel)]="skuForm.published" name="skuPublished" type="checkbox" />
                <span>Publicar en storefront</span>
              </label>
            </div>

            <div class="admin-form-actions admin-field--full">
              <button class="admin-button admin-button--primary" type="submit" [disabled]="formSaving || productOptions.length === 0">
                {{ formSaving ? 'Guardando...' : editingSkuId ? 'Guardar cambios' : 'Crear SKU' }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetForm()">
                Limpiar
              </button>
            </div>
          </form>

          <p class="admin-copy" style="margin-top:16px;" *ngIf="productOptions.length === 0">
            Necesitas al menos un producto para registrar SKUs.
          </p>
        </article>

        <ng-template #readOnlyCatalog>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">Modo consulta</h2>
            <p class="admin-copy" style="margin:0;">
              Solo el rol <code>ADMIN</code> puede crear o editar SKUs.
            </p>
          </article>
        </ng-template>

        <form class="admin-panel" (ngSubmit)="applyFilters()" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;">
          <label style="flex:1 1 320px;">
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Buscar</span>
            <input
              [(ngModel)]="searchTerm"
              name="searchTerm"
              placeholder="SKU, producto, marca o categoria..."
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            <button class="admin-button admin-button--primary" type="submit" [disabled]="loading">
              Aplicar
            </button>
            <button class="admin-button admin-button--secondary" type="button" (click)="resetFilters()">
              Limpiar
            </button>
          </div>
        </form>

        <div *ngIf="errorMessage" class="admin-alert admin-alert--error" role="alert" aria-live="assertive">
          {{ errorMessage }}
        </div>

        <div *ngIf="actionMessage" class="admin-alert admin-alert--info" role="status" aria-live="polite">
          {{ actionMessage }}
        </div>

        <article class="admin-panel" *ngIf="items.length > 0; else emptyState">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">
            <strong>{{ total }} registros</strong>
            <span class="admin-badge">Pagina {{ page }} de {{ totalPages }}</span>
          </div>

          <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Producto</th>
                <th>Stock minimo</th>
                <th>Precio ref.</th>
                <th>Estado</th>
                <th>Publicacion</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of items">
                <td>
                  <strong style="font-family:var(--font-mono);">{{ item.skuCode }}</strong>
                  <div class="admin-copy">{{ item.brand || 'Sin marca' }} / {{ item.version || 'Sin version' }}</div>
                </td>
                <td>
                  <strong>{{ item.product.name }}</strong>
                  <div class="admin-copy">{{ item.product.category.name }}</div>
                </td>
                <td>{{ item.minStock }}</td>
                <td>{{ money(item.referencePrice) | currency: 'USD' }}</td>
                <td>{{ booleanLabel(item.active, 'Activo', 'Inactivo') }}</td>
                <td>{{ booleanLabel(item.published, 'Publicado', 'Oculto') }}</td>
                <td>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;" *ngIf="canManageSkus(); else readOnlyActions">
                    <button class="admin-button admin-button--secondary" type="button" (click)="editSku(item)">
                      Editar
                    </button>
                    <button
                      class="admin-button admin-button--secondary"
                      type="button"
                      [disabled]="savingId === item.id"
                      (click)="toggleSkuActive(item)"
                    >
                      {{ item.active ? 'Desactivar' : 'Activar' }}
                    </button>
                    <button
                      class="admin-button admin-button--secondary"
                      type="button"
                      [disabled]="savingId === item.id"
                      (click)="toggleSkuPublished(item)"
                    >
                      {{ item.published ? 'Ocultar' : 'Publicar' }}
                    </button>
                  </div>
                  <ng-template #readOnlyActions>
                    <span class="admin-copy">Solo lectura</span>
                  </ng-template>
                </td>
              </tr>
            </tbody>
          </table>
          </div>

          <div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:18px;">
            <button class="admin-button admin-button--secondary" type="button" [disabled]="page <= 1 || loading" (click)="goToPage(page - 1)">
              Pagina anterior
            </button>
            <button class="admin-button admin-button--secondary" type="button" [disabled]="page >= totalPages || loading" (click)="goToPage(page + 1)">
              Siguiente pagina
            </button>
          </div>
        </article>

        <ng-template #emptyState>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">
              {{ loading ? 'Cargando SKUs...' : 'No hay SKUs para esos filtros.' }}
            </h2>
            <p class="admin-copy">Ajusta los filtros o registra SKUs para ver resultados aqui.</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Administra el catalogo tecnico de SKUs garantizando que la tabla operativa se pinte desde el
 * primer render y que las opciones del formulario respeten los limites reales del backend.
 */
export class AdminSkusPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly session = inject(AdminSessionService);

  protected items: AdminSku[] = [];
  protected productOptions: AdminProduct[] = [];
  protected skuForm: SkuFormState = this.createEmptyForm();
  protected editingSkuId: number | null = null;
  protected searchTerm = '';
  protected loading = true;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;
  protected savingId: number | null = null;
  protected formSaving = false;
  protected page = 1;
  protected totalPages = 1;
  protected total = 0;

  /**
   * Carga el listado principal y el selector de productos en paralelo para que un preload auxiliar
   * no bloquee la visibilidad del modulo completo.
   */
  async ngOnInit(): Promise<void> {
    await Promise.allSettled([this.loadProductOptions(), this.load()]);
  }

  protected canManageSkus(): boolean {
    return this.session.hasAnyRole(['ADMIN']);
  }

  protected booleanLabel(value: boolean, positive: string, negative: string): string {
    return formatAdminBoolean(value, positive, negative);
  }

  protected money(value: string | null): number {
    return parseMoney(value);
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

  protected editSku(item: AdminSku): void {
    this.editingSkuId = item.id;
    this.skuForm = {
      productId: item.productId,
      skuCode: item.skuCode,
      brand: item.brand ?? '',
      version: item.version ?? '',
      isOriginal: item.isOriginal,
      voltage: item.voltage ?? '',
      referencePrice: item.referencePrice === null ? null : parseMoney(item.referencePrice),
      minStock: item.minStock,
      published: item.published
    };
    this.actionMessage = null;
  }

  protected resetForm(): void {
    this.editingSkuId = null;
    this.skuForm = this.createEmptyForm();
  }

  protected async saveSku(): Promise<void> {
    const productId = this.skuForm.productId;
    const skuCode = this.skuForm.skuCode.trim();
    const minStock = this.skuForm.minStock ?? 0;
    const referencePrice = this.skuForm.referencePrice;

    if (!productId || productId <= 0) {
      this.actionMessage = 'Selecciona un producto valido para el SKU.';
      return;
    }

    if (skuCode.length < 2) {
      this.actionMessage = 'El codigo SKU necesita al menos 2 caracteres.';
      return;
    }

    if (!Number.isInteger(minStock) || minStock < 0) {
      this.actionMessage = 'El stock minimo debe ser un entero mayor o igual a 0.';
      return;
    }

    if (referencePrice !== null && (!Number.isFinite(referencePrice) || referencePrice < 0)) {
      this.actionMessage = 'El precio de referencia debe ser mayor o igual a 0.';
      return;
    }

    this.formSaving = true;
    this.actionMessage = null;

    const payload = {
      productId,
      skuCode,
      brand: this.optionalText(this.skuForm.brand),
      version: this.optionalText(this.skuForm.version),
      isOriginal: this.skuForm.isOriginal,
      voltage: this.optionalText(this.skuForm.voltage),
      referencePrice: referencePrice ?? undefined,
      minStock,
      published: this.skuForm.published
    };

    try {
      if (this.editingSkuId) {
        await firstValueFrom(this.api.updateSku(this.editingSkuId, payload));
        this.actionMessage = 'SKU actualizado correctamente.';
      } else {
        await firstValueFrom(this.api.createSku(payload));
        this.actionMessage = 'SKU creado correctamente.';
      }

      this.resetForm();
      this.page = 1;
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo guardar el SKU.');
    } finally {
      this.formSaving = false;
    }
  }

  protected async toggleSkuActive(item: AdminSku): Promise<void> {
    this.savingId = item.id;
    this.actionMessage = null;

    try {
      await firstValueFrom(this.api.setSkuActive(item.id, !item.active));
      this.actionMessage = 'Estado operativo de SKU actualizado.';
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo completar la accion.');
    } finally {
      this.savingId = null;
    }
  }

  protected async toggleSkuPublished(item: AdminSku): Promise<void> {
    this.savingId = item.id;
    this.actionMessage = null;

    try {
      await firstValueFrom(this.api.setSkuPublished(item.id, !item.published));
      this.actionMessage = 'Publicacion de SKU actualizada.';
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo completar la accion.');
    } finally {
      this.savingId = null;
    }
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const response = await firstValueFrom(
        this.api.listSkus({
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
      this.total = response.total;
    } catch (error) {
      this.items = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar el modulo de SKUs.');
    } finally {
      this.loading = false;
    }
  }

  /**
   * Recupera productos elegibles para asociar SKUs sin sobrepasar el tamano de pagina maximo que
   * valida la API administrativa.
   */
  private async loadProductOptions(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.api.listProducts({
          page: 1,
          size: 100,
          sort: 'name',
          order: 'asc'
        })
      );
      this.productOptions = response.items;
    } catch {
      this.productOptions = [];
    }
  }

  private createEmptyForm(): SkuFormState {
    return {
      productId: null,
      skuCode: '',
      brand: '',
      version: '',
      isOriginal: true,
      voltage: '',
      referencePrice: null,
      minStock: 0,
      published: false
    };
  }

  private optionalText(value: string): string | undefined {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }
}
