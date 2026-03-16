import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { StorefrontApiService } from '../../core/api/storefront-api.service';
import {
  StorefrontCategorySummary,
  StorefrontProductListItem
} from '../../core/api/storefront-api.models';
import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import { StorefrontAssetPlaceholderComponent } from '../../shared/ui/storefront-asset-placeholder.component';
import { StorefrontCategoryCardComponent } from '../../shared/ui/storefront-category-card.component';
import { StorefrontIconComponent } from '../../shared/ui/storefront-icon.component';
import { StorefrontProductCardComponent } from '../../shared/ui/storefront-product-card.component';
import {
  formatAvailabilityStatus,
  formatProductPriceRange,
  storefrontCategoryCoverPath,
  storefrontProductCoverPath
} from '../../shared/utils/storefront-format.utils';

@Component({
  selector: 'app-home-page',
  imports: [
    CommonModule,
    RouterLink,
    StorefrontAssetPlaceholderComponent,
    StorefrontCategoryCardComponent,
    StorefrontIconComponent,
    StorefrontProductCardComponent
  ],
  template: `
    <section class="sf-section">
      <div class="sf-container sf-grid sf-grid-2 sf-home-hero">
        <div class="sf-card sf-home-hero__main">
          <span class="sf-eyebrow">Storefront</span>
          <h1 class="sf-title">Consulta productos publicados, organiza tu carrito y genera tu orden web.</h1>
          <p class="sf-copy">
            Revisa categorías, compara variantes disponibles y prepara tu compra con retiro en tienda
            o envío coordinado, sin salir del flujo del comprador.
          </p>
          <div class="sf-inline-actions sf-section-note">
            <a class="sf-button sf-button--primary" routerLink="/catalogo">Explorar catálogo</a>
            <a class="sf-button sf-button--secondary" routerLink="/cuenta">Entrar a mi cuenta</a>
          </div>
        </div>

        <aside class="sf-card">
          <app-storefront-asset-placeholder
            title="Visual hero del storefront"
            path="storefront/public/images/banners/home-storefront-panel.webp"
            size="wide"
          />

          <span class="sf-kicker sf-section-note">Aspectos clave del proceso</span>
          <div class="sf-helper-list" style="margin-top: 16px;">
            <div class="sf-helper-list__item">
              <strong class="sf-badge sf-home-hero__badge">
                <app-storefront-icon name="stack-2" label="Catálogo publicado" />
                <span>Catálogo publicado</span>
              </strong>
              <p class="sf-copy" style="margin-top: 12px;">
                La tienda muestra categorías, productos y variantes disponibles para consulta del comprador.
              </p>
            </div>
            <div class="sf-helper-list__item">
              <strong class="sf-badge sf-home-hero__badge">
                <app-storefront-icon name="truck-delivery" label="Retiro o envío" />
                <span>Retiro o envío</span>
              </strong>
              <p class="sf-copy" style="margin-top: 12px;">
                Puedes completar una orden web con dirección de entrega o retiro en tienda según corresponda.
              </p>
            </div>
            <div class="sf-helper-list__item">
              <strong class="sf-badge sf-home-hero__badge">
                <app-storefront-icon name="shield-check" label="Seguimiento claro" />
                <span>Seguimiento claro</span>
              </strong>
              <p class="sf-copy" style="margin-top: 12px;">
                La cuenta del comprador conserva carrito, direcciones e historial para facilitar el seguimiento.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <section class="sf-section">
      <div class="sf-container">
        <div class="sf-toolbar">
            <div>
              <div class="sf-eyebrow">Categorias</div>
              <h2 class="sf-title">Accede rapido a las familias principales</h2>
            </div>
            <a class="sf-button sf-button--secondary" routerLink="/catalogo">Ver todo</a>
        </div>

        <div class="sf-alert sf-alert--error" *ngIf="errorMessage">{{ errorMessage }}</div>

        <div class="sf-grid sf-grid-3" *ngIf="categories.length > 0; else categoriesState">
          <app-storefront-category-card *ngFor="let category of categories" [category]="category" />
        </div>

        <ng-template #categoriesState>
          <article class="sf-card sf-state-card">
            <h3 class="sf-state-card__title" style="font-size: 1.5rem;">
              {{ loading ? 'Cargando categorías...' : 'No hay categorías publicadas todavía.' }}
            </h3>
            <p class="sf-state-card__copy">
              Cuando existan categorías publicadas, aparecerán aquí para facilitar la exploración inicial.
            </p>
          </article>
        </ng-template>
      </div>
    </section>

    <section class="sf-section">
      <div class="sf-container">
        <div class="sf-toolbar">
            <div>
              <div class="sf-eyebrow">Destacados</div>
              <h2 class="sf-title">Productos listos para revisar y llevar al carrito</h2>
            </div>
        </div>

        <div class="sf-grid sf-grid-3" *ngIf="featuredProducts.length > 0; else productsState">
          <app-storefront-product-card *ngFor="let product of featuredProducts" [product]="product" />
        </div>

        <ng-template #productsState>
          <article class="sf-card sf-state-card">
            <h3 class="sf-state-card__title" style="font-size: 1.5rem;">
              {{ loading ? 'Cargando productos...' : 'No hay productos publicados.' }}
            </h3>
            <p class="sf-state-card__copy">
              Cuando existan productos publicados, se mostrarán aquí como acceso rápido al detalle.
            </p>
          </article>
        </ng-template>
      </div>
    </section>
  `,
  styles: `
    .sf-home-hero {
      align-items: center;
    }

    .sf-home-hero__main {
      padding: 34px;
    }

    .sf-home-hero__badge {
      display: inline-flex;
      align-items: center;
      justify-content: flex-start;
      width: fit-content;
      padding: 8px 12px;
      min-height: 40px;
    }

    .sf-home-hero__badge app-storefront-icon {
      align-self: center;
    }

    .sf-home-hero__badge span {
      display: inline-flex;
      align-items: center;
    }

    @media (max-width: 640px) {
      .sf-home-hero__main {
        padding: 28px;
      }
    }
  `
})
export class HomePageComponent implements OnInit {
  private readonly api = inject(StorefrontApiService);

  protected categories: StorefrontCategorySummary[] = [];
  protected featuredProducts: StorefrontProductListItem[] = [];
  protected loading = true;
  protected errorMessage: string | null = null;

  async ngOnInit(): Promise<void> {
    try {
      const [categories, products] = await Promise.all([
        firstValueFrom(this.api.listCategories()),
        firstValueFrom(this.api.listProducts({ page: 1, size: 3 }))
      ]);

      this.categories = categories ?? [];
      this.featuredProducts = products?.items ?? [];
      this.errorMessage = null;
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo cargar la home del storefront.');
    } finally {
      this.loading = false;
    }
  }

  protected availabilityLabel(product: StorefrontProductListItem): string {
    return formatAvailabilityStatus(product.availabilityStatus);
  }

  protected priceLabel(product: StorefrontProductListItem): string {
    const price = formatProductPriceRange(product);
    return price === 'Precio por confirmar' ? price : `$${price}`;
  }

  protected productCoverPath(productName: string): string {
    return storefrontProductCoverPath(productName);
  }

  protected categoryCoverPath(categoryName: string): string {
    return storefrontCategoryCoverPath(categoryName);
  }
}
