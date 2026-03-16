import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminCategory, AdminProduct } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminSessionService } from '../../core/auth/admin-session.service';
import { formatAdminBoolean } from '../../shared/utils/admin-format.utils';

type ProductFormState = {
  categoryId: number | null;
  name: string;
  description: string;
  published: boolean;
};

@Component({
  selector: 'app-admin-products-page',
  imports: [CommonModule, DatePipe, FormsModule],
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
      min-height: 110px;
      resize: vertical;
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
          <h1 class="admin-title">Productos</h1>
          <p class="admin-copy">
            Administra el catalogo y deja cada producto listo para publicacion y venta.
          </p>
        </div>

        <article class="admin-panel" *ngIf="canManageProducts(); else readOnlyCatalog">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">
                {{ editingProductId ? 'Editar producto #' + editingProductId : 'Registrar producto' }}
              </h2>
              <p class="admin-copy" style="margin:0;">
                Asigna cada producto a una categoria existente y deja la publicacion lista.
              </p>
            </div>
            <span class="admin-badge">{{ editingProductId ? 'Guardar cambios' : 'Crear producto' }}</span>
          </div>

          <form class="admin-form-grid admin-form-grid--2" style="margin-top:18px;" (ngSubmit)="saveProduct()">
            <label class="admin-field">
              <span>Categoria</span>
              <select [(ngModel)]="productForm.categoryId" name="productCategoryId">
                <option [ngValue]="null">Selecciona una categoria</option>
                <option *ngFor="let category of categoryOptions" [ngValue]="category.id">
                  {{ category.name }}
                </option>
              </select>
            </label>

            <label class="admin-field">
              <span>Nombre</span>
              <input [(ngModel)]="productForm.name" name="productName" placeholder="Kit de inicio Arduino UNO" />
            </label>

            <label class="admin-field admin-field--full">
              <span>Descripcion</span>
              <textarea
                [(ngModel)]="productForm.description"
                name="productDescription"
                placeholder="Descripcion comercial corta para catalogo y storefront."
              ></textarea>
            </label>

            <label class="admin-inline-check">
              <input [(ngModel)]="productForm.published" name="productPublished" type="checkbox" />
              <span>Publicar en storefront</span>
            </label>

            <div class="admin-form-actions">
              <button class="admin-button admin-button--primary" type="submit" [disabled]="formSaving || categoryOptions.length === 0">
                {{ formSaving ? 'Guardando...' : editingProductId ? 'Guardar cambios' : 'Crear producto' }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetForm()">
                Limpiar
              </button>
            </div>
          </form>

          <p class="admin-copy" style="margin-top:16px;" *ngIf="categoryOptions.length === 0">
            Necesitas al menos una categoria para registrar productos.
          </p>
        </article>

        <ng-template #readOnlyCatalog>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">Modo consulta</h2>
            <p class="admin-copy" style="margin:0;">
              Solo el rol <code>ADMIN</code> puede crear o editar productos.
            </p>
          </article>
        </ng-template>

        <form class="admin-panel" (ngSubmit)="applyFilters()" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;">
          <label style="flex:1 1 320px;">
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Buscar</span>
            <input
              [(ngModel)]="searchTerm"
              name="searchTerm"
              placeholder="Producto o categoria..."
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            <button class="admin-button admin-button--primary" type="submit" [disabled]="loading">
              Aplicar filtros
            </button>
            <button class="admin-button admin-button--secondary" type="button" (click)="resetFilters()">
              Limpiar filtros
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
                <th>Producto</th>
                <th>Categoria</th>
                <th>Estado</th>
                <th>Publicacion</th>
                <th>Actualizado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of items">
                <td>
                  <strong>{{ item.name }}</strong>
                  <div class="admin-copy">{{ item.description || 'Sin descripcion' }}</div>
                </td>
                <td>{{ item.category.name }}</td>
                <td>{{ booleanLabel(item.active, 'Activo', 'Inactivo') }}</td>
                <td>{{ booleanLabel(item.published, 'Publicado', 'Oculto') }}</td>
                <td>{{ item.updatedAt | date: 'short' }}</td>
                <td>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;" *ngIf="canManageProducts(); else readOnlyActions">
                    <button class="admin-button admin-button--secondary" type="button" (click)="editProduct(item)">
                      Editar
                    </button>
                    <button
                      class="admin-button admin-button--secondary"
                      type="button"
                      [disabled]="savingId === item.id"
                      (click)="toggleProductActive(item)"
                    >
                      {{ item.active ? 'Desactivar producto' : 'Activar producto' }}
                    </button>
                    <button
                      class="admin-button admin-button--secondary"
                      type="button"
                      [disabled]="savingId === item.id"
                      (click)="toggleProductPublished(item)"
                    >
                      {{ item.published ? 'Ocultar en catalogo' : 'Publicar en catalogo' }}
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
              {{ loading ? 'Cargando productos...' : 'No hay productos para esos filtros.' }}
            </h2>
            <p class="admin-copy">Ajusta los filtros o registra productos para ver resultados aqui.</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Administra la consulta y el alta rapida de productos con un estado de carga inicial estable
 * para que la primera pintura no cambie de forma brusca durante `ngOnInit`.
 */
export class AdminProductsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly session = inject(AdminSessionService);

  protected items: AdminProduct[] = [];
  protected categoryOptions: AdminCategory[] = [];
  protected productForm: ProductFormState = this.createEmptyForm();
  protected editingProductId: number | null = null;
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
   * Dispara el listado principal y la carga de categorias en paralelo para que una ayuda de
   * formulario lenta o fallida no bloquee la tabla operativa de productos.
   */
  async ngOnInit(): Promise<void> {
    await Promise.allSettled([this.loadCategoryOptions(), this.load()]);
  }

  protected canManageProducts(): boolean {
    return this.session.hasAnyRole(['ADMIN']);
  }

  protected booleanLabel(value: boolean, positive: string, negative: string): string {
    return formatAdminBoolean(value, positive, negative);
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

  protected editProduct(item: AdminProduct): void {
    this.editingProductId = item.id;
    this.productForm = {
      categoryId: item.categoryId,
      name: item.name,
      description: item.description ?? '',
      published: item.published
    };
    this.actionMessage = null;
  }

  protected resetForm(): void {
    this.editingProductId = null;
    this.productForm = this.createEmptyForm();
  }

  protected async saveProduct(): Promise<void> {
    const categoryId = this.productForm.categoryId;
    const name = this.productForm.name.trim();

    if (!categoryId || categoryId <= 0) {
      this.actionMessage = 'Selecciona una categoria valida para el producto.';
      return;
    }

    if (name.length < 2) {
      this.actionMessage = 'El producto necesita un nombre de al menos 2 caracteres.';
      return;
    }

    this.formSaving = true;
    this.actionMessage = null;

    try {
      if (this.editingProductId) {
        await firstValueFrom(
          this.api.updateProduct(this.editingProductId, {
            categoryId,
            name,
            description: this.optionalText(this.productForm.description),
            published: this.productForm.published
          })
        );
        this.actionMessage = 'Producto actualizado correctamente.';
      } else {
        await firstValueFrom(
          this.api.createProduct({
            categoryId,
            name,
            description: this.optionalText(this.productForm.description),
            published: this.productForm.published
          })
        );
        this.actionMessage = 'Producto creado correctamente.';
      }

      this.resetForm();
      this.page = 1;
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo guardar el producto.');
    } finally {
      this.formSaving = false;
    }
  }

  protected async toggleProductActive(item: AdminProduct): Promise<void> {
    this.savingId = item.id;
    this.actionMessage = null;

    try {
      await firstValueFrom(this.api.setProductActive(item.id, !item.active));
      this.actionMessage = 'Estado operativo de producto actualizado.';
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo completar la accion.');
    } finally {
      this.savingId = null;
    }
  }

  protected async toggleProductPublished(item: AdminProduct): Promise<void> {
    this.savingId = item.id;
    this.actionMessage = null;

    try {
      await firstValueFrom(this.api.setProductPublished(item.id, !item.published));
      this.actionMessage = 'Publicacion de producto actualizada.';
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
        this.api.listProducts({
          q: this.searchTerm.trim() || undefined,
          page: this.page,
          size: 10,
          sort: 'name',
          order: 'asc'
        })
      );
      this.items = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
      this.total = response.total;
    } catch (error) {
      this.items = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar el modulo de productos.');
    } finally {
      this.loading = false;
    }
  }

  /**
   * Recupera categorias solo para el formulario y respeta el maximo permitido por la API para
   * evitar errores 400 que vacien el selector aun cuando el backend este sano.
   */
  private async loadCategoryOptions(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.api.listCategories({
          page: 1,
          size: 100,
          sort: 'name',
          order: 'asc'
        })
      );
      this.categoryOptions = response.items;
    } catch {
      this.categoryOptions = [];
    }
  }

  private createEmptyForm(): ProductFormState {
    return {
      categoryId: null,
      name: '',
      description: '',
      published: false
    };
  }

  private optionalText(value: string): string | undefined {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }
}
