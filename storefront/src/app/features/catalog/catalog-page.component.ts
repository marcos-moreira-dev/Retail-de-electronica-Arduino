import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { StorefrontApiService } from '../../core/api/storefront-api.service';
import {
  StorefrontCategorySummary,
  StorefrontProductListItem,
  StorefrontProductListResponse
} from '../../core/api/storefront-api.models';
import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import {
  formatAvailabilityStatus,
  formatProductPriceRange,
  statusToneClass,
  storefrontProductCoverPath
} from '../../shared/utils/storefront-format.utils';
import { StorefrontProductCardComponent } from '../../shared/ui/storefront-product-card.component';

@Component({
  selector: 'app-catalog-page',
  imports: [CommonModule, FormsModule, StorefrontProductCardComponent],
  template: `
    <section class="sf-section">
      <div class="sf-container">
        <div class="sf-toolbar">
          <div>
            <div class="sf-eyebrow">Catálogo</div>
            <h1 class="sf-title">Busca productos publicados y filtra por la familia que necesitas</h1>
          </div>
        </div>

        <form class="sf-grid sf-grid-2" (ngSubmit)="applyFilters()">
          <label class="sf-field">
            <span>Buscar</span>
            <input
              class="sf-toolbar__search"
              [(ngModel)]="searchTerm"
              name="searchTerm"
              placeholder="Buscar kits, placas o sensores..."
            />
          </label>

          <label class="sf-field">
            <span>Categoria</span>
            <select [(ngModel)]="selectedCategoryId" name="selectedCategoryId">
              <option [ngValue]="null">Todas las categorías</option>
              <option *ngFor="let category of categories" [ngValue]="category.id">
                {{ category.name }}
              </option>
            </select>
          </label>

          <div class="sf-inline-actions">
            <button class="sf-button sf-button--primary" type="submit">Aplicar filtros</button>
            <button class="sf-button sf-button--secondary" type="button" (click)="resetFilters()">
              Limpiar filtros
            </button>
          </div>
        </form>

        <div class="sf-chip-row" style="margin: 24px 0;" *ngIf="categories.length > 0">
          <button
            class="sf-chip"
            [class.sf-chip--active]="selectedCategoryId === null"
            type="button"
            (click)="setCategory(null)"
          >
            Todas
          </button>
          <button
            class="sf-chip"
            type="button"
            *ngFor="let category of categories"
            [class.sf-chip--active]="selectedCategoryId === category.id"
            (click)="setCategory(category.id)"
          >
            {{ category.name }}
          </button>
        </div>

        <div class="sf-alert sf-alert--error" *ngIf="errorMessage">{{ errorMessage }}</div>

        <div class="sf-chip-row" style="margin: 18px 0 0;" *ngIf="!loading && !errorMessage">
          <span class="sf-chip">{{ pagination.total }} resultados</span>
          <span class="sf-chip">Página {{ pagination.page }} de {{ pagination.totalPages }}</span>
        </div>

        <div class="sf-grid sf-grid-3" *ngIf="products.length > 0; else emptyState">
          <app-storefront-product-card *ngFor="let product of products" [product]="product" />
        </div>

        <ng-template #emptyState>
          <article class="sf-card sf-state-card">
            <h2 class="sf-state-card__title" style="font-size: 1.5rem;">
              {{ loading ? 'Cargando catálogo...' : 'No hay productos para esos filtros.' }}
            </h2>
            <p class="sf-state-card__copy">
              Ajusta la búsqueda o revisa otra categoría para continuar con la exploración.
            </p>
          </article>
        </ng-template>

        <div class="sf-inline-actions" style="margin-top: 24px;" *ngIf="pagination.totalPages > 1">
          <button
            class="sf-button sf-button--secondary"
            type="button"
            [disabled]="pagination.page <= 1 || loading"
            (click)="goToPage(pagination.page - 1)"
          >
            Página anterior
          </button>
          <span class="sf-chip">Página {{ pagination.page }} de {{ pagination.totalPages }}</span>
          <button
            class="sf-button sf-button--secondary"
            type="button"
            [disabled]="pagination.page >= pagination.totalPages || loading"
            (click)="goToPage(pagination.page + 1)"
          >
            Siguiente página
          </button>
        </div>
      </div>
    </section>
  `
})
/**
 * Presenta el catalogo publicado con filtros livianos, asegurando que la primera pintura ya nazca
 * en modo de carga y que la lectura de categorias no bloquee la lista principal de productos.
 */
export class CatalogPageComponent implements OnInit {
  private readonly api = inject(StorefrontApiService);

  protected categories: StorefrontCategorySummary[] = [];
  protected products: StorefrontProductListItem[] = [];
  protected searchTerm = '';
  protected selectedCategoryId: number | null = null;
  protected loading = true;
  protected errorMessage: string | null = null;
  protected pagination: Pick<StorefrontProductListResponse, 'page' | 'limit' | 'total' | 'totalPages'> =
    {
      page: 1,
      limit: 9,
      total: 0,
      totalPages: 1
    };

  /**
   * Resuelve categorias y productos en paralelo para que una lectura auxiliar lenta no deje al
   * catalogo detenido antes de mostrar resultados o un estado vacio real.
   */
  async ngOnInit(): Promise<void> {
    await Promise.allSettled([this.loadCategories(), this.loadProducts()]);
  }

  protected async applyFilters(): Promise<void> {
    this.pagination.page = 1;
    await this.loadProducts();
  }

  protected async resetFilters(): Promise<void> {
    this.searchTerm = '';
    this.selectedCategoryId = null;
    this.pagination.page = 1;
    await this.loadProducts();
  }

  protected async setCategory(categoryId: number | null): Promise<void> {
    this.selectedCategoryId = categoryId;
    this.pagination.page = 1;
    await this.loadProducts();
  }

  protected async goToPage(page: number): Promise<void> {
    this.pagination.page = page;
    await this.loadProducts();
  }

  protected availabilityLabel(product: StorefrontProductListItem): string {
    return formatAvailabilityStatus(product.availabilityStatus);
  }

  protected priceLabel(product: StorefrontProductListItem): string {
    const price = formatProductPriceRange(product);
    return price === 'Precio por confirmar' ? price : `$${price}`;
  }

  protected statusClass(status: StorefrontProductListItem['availabilityStatus']): string {
    return statusToneClass(status);
  }

  protected productCoverPath(productName: string): string {
    return storefrontProductCoverPath(productName);
  }

  /**
   * Recupera las categorias publicadas y conserva cualquier fallo encapsulado sin impedir que la
   * cuadricula principal de productos pueda terminar de renderizar.
   */
  private async loadCategories(): Promise<void> {
    try {
      this.categories = await firstValueFrom(this.api.listCategories());
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudieron cargar las categorias.');
    }
  }

  private async loadProducts(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const response = await firstValueFrom(
        this.api.listProducts({
          q: this.searchTerm.trim() || undefined,
          categoryId: this.selectedCategoryId,
          page: this.pagination.page,
          size: this.pagination.limit
        })
      );

      this.products = response.items;
      this.pagination = {
        page: response.page,
        limit: response.limit,
        total: response.total,
        totalPages: response.totalPages
      };
    } catch (error) {
      this.products = [];
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo cargar el catalogo.');
    } finally {
      this.loading = false;
    }
  }
}
