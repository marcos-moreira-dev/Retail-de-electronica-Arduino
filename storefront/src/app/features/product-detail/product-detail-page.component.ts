import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { distinctUntilChanged, firstValueFrom, map } from 'rxjs';

import { StorefrontCartStateService } from '../../core/cart/storefront-cart.state.service';
import { StorefrontApiService } from '../../core/api/storefront-api.service';
import { StorefrontProductDetail, StorefrontSku } from '../../core/api/storefront-api.models';
import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';
import { StorefrontAuthRequiredComponent } from '../../shared/ui/storefront-auth-required.component';
import { StorefrontAssetPlaceholderComponent } from '../../shared/ui/storefront-asset-placeholder.component';
import {
  formatAvailabilityStatus,
  formatProductPriceRange,
  parseMoney,
  statusToneClass,
  storefrontProductCoverPath
} from '../../shared/utils/storefront-format.utils';

@Component({
  selector: 'app-product-detail-page',
  imports: [
    CommonModule,
    CurrencyPipe,
    FormsModule,
    RouterLink,
    StorefrontAuthRequiredComponent,
    StorefrontAssetPlaceholderComponent
  ],
  template: `
    <section class="sf-section">
      <div class="sf-container sf-grid" *ngIf="loading">
        <article class="sf-card sf-state-card">
          <h1 class="sf-state-card__title">Cargando producto...</h1>
          <p class="sf-state-card__copy">Estamos consultando la información publicada del producto.</p>
        </article>
      </div>

      <div class="sf-container sf-grid" *ngIf="!loading && errorMessage">
        <article class="sf-card sf-state-card">
          <h1 class="sf-state-card__title">No se pudo abrir el producto</h1>
          <p class="sf-state-card__copy">{{ errorMessage }}</p>
          <div class="sf-inline-actions">
            <a class="sf-button sf-button--secondary" routerLink="/catalogo">Volver al catálogo</a>
          </div>
        </article>
      </div>

      <div class="sf-container sf-grid sf-grid-2" *ngIf="!loading && product">
        <article class="sf-card sf-product-detail-main">
          <app-storefront-asset-placeholder
            [title]="'Cover principal de ' + product.name"
            [path]="productCoverPath(product.name)"
            size="wide"
          />

          <div class="sf-grid sf-grid-3 sf-section-note">
            <article class="sf-card sf-product-stat-card">
              <span class="sf-kicker">Variantes</span>
              <strong class="sf-product-stat-card__value">
                {{ product.skuCount }}
              </strong>
              <p class="sf-copy">Revisa las opciones disponibles y elige la variante que mejor se ajuste a tu compra.</p>
            </article>

            <article class="sf-card sf-product-stat-card">
              <span class="sf-kicker">Precio de referencia</span>
              <strong class="sf-product-stat-card__value">
                {{ productPriceLabel() }}
              </strong>
              <p class="sf-copy">El valor final depende de la variante seleccionada y su disponibilidad comercial.</p>
            </article>

            <article class="sf-card sf-product-stat-card">
              <span class="sf-kicker">Variante activa</span>
              <strong class="sf-product-stat-card__code">
                {{ selectedSku?.skuCode || 'Por seleccionar' }}
              </strong>
              <p class="sf-copy">{{ selectedSkuSummary() }}</p>
            </article>
          </div>

          <span class="sf-badge sf-section-note">{{ product.category.name }}</span>
          <h1 class="sf-title" style="margin-top: 20px;">{{ product.name }}</h1>
          <p class="sf-copy">{{ product.description || 'Producto publicado sin descripción comercial.' }}</p>

          <div class="sf-chip-row sf-section-note">
              <span class="sf-chip">{{ product.skuCount }} variantes publicadas</span>
              <span class="sf-chip">{{ availabilityLabel(selectedSku || product) }}</span>
          </div>

          <div class="sf-card-list sf-section-note">
            <button
              class="sf-card sf-sku-card"
              type="button"
              *ngFor="let sku of product.skus"
              (click)="selectSku(sku)"
              [class.is-selected]="selectedSku?.id === sku.id"
            >
              <div class="sf-sku-card__head">
                <strong>{{ sku.skuCode }}</strong>
                <span class="sf-status-pill" [ngClass]="statusClass(sku.availabilityStatus)">
                  {{ availabilityLabel(sku) }}
                </span>
              </div>
              <p class="sf-copy sf-sku-card__meta">
                {{ sku.brand || 'Marca no registrada' }}
                <span *ngIf="sku.version"> - {{ sku.version }}</span>
                <span *ngIf="sku.voltage"> - {{ sku.voltage }}</span>
              </p>
              <strong *ngIf="sku.referencePrice" class="sf-sku-card__price">
                {{ priceValue(sku.referencePrice) | currency: 'USD' }}
              </strong>
            </button>
          </div>
        </article>

        <aside class="sf-card sf-product-detail-side" *ngIf="selectedSku">
          <span class="sf-kicker">Resumen de compra</span>
          <strong class="sf-product-detail-side__price">
            {{
              selectedSku.referencePrice
                ? (priceValue(selectedSku.referencePrice) | currency: 'USD')
                : 'Precio por confirmar'
            }}
          </strong>
          <p class="sf-copy sf-product-detail-side__copy">
            {{ availabilityLabel(selectedSku) }}. La tienda confirma la disponibilidad comercial sin mostrar stock exacto.
          </p>

          <div class="sf-helper-list sf-section-note">
            <div class="sf-helper-list__item">
              <strong>Variante seleccionada</strong>
              <p class="sf-copy">{{ selectedSkuSummary() }}</p>
            </div>
            <div class="sf-helper-list__item">
              <strong>Antes de agregar</strong>
              <p class="sf-copy">Confirma la variante, la cantidad y la disponibilidad comercial antes de enviarlo al carrito.</p>
            </div>
          </div>

          <label class="sf-field sf-section-note">
            <span>Cantidad</span>
            <input type="number" min="1" [(ngModel)]="quantity" name="quantity" />
          </label>

          <div class="sf-alert sf-alert--error" *ngIf="actionMessage">{{ actionMessage }}</div>

          <div class="sf-inline-actions sf-section-note" *ngIf="session.isAuthenticated(); else loginRequired">
            <button
              class="sf-button sf-button--primary"
              type="button"
              [disabled]="!selectedSku.canPurchase || addingToCart"
              (click)="addToCart()"
            >
                {{ addingToCart ? 'Agregando...' : 'Agregar al carrito' }}
              </button>
              <a class="sf-button sf-button--secondary" routerLink="/catalogo">Volver al catálogo</a>
            </div>

          <ng-template #loginRequired>
            <app-storefront-auth-required
              title="Inicia sesión para usar el carrito"
              description="Tu carrito queda asociado a tu cuenta para que puedas continuar con la compra y revisar la orden más adelante."
            />
          </ng-template>
        </aside>
      </div>
    </section>
  `,
  styles: `
    .sf-product-detail-main {
      padding: 34px;
    }

    .sf-product-stat-card {
      background: var(--sf-surface-alt);
    }

    .sf-product-stat-card__value {
      display: block;
      margin-top: 10px;
      font-family: var(--font-display);
      font-size: 1.5rem;
    }

    .sf-product-stat-card__code {
      display: block;
      margin-top: 10px;
      font-family: var(--font-display);
      font-size: 1.1rem;
    }

    .sf-sku-card {
      text-align: left;
      cursor: pointer;
      transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
    }

    .sf-sku-card:hover {
      transform: translateY(-1px);
    }

    .sf-sku-card.is-selected {
      border-color: var(--sf-brand);
      box-shadow: 0 10px 24px rgba(15, 118, 110, 0.12);
    }

    .sf-sku-card__head {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: center;
    }

    .sf-sku-card__meta {
      margin-top: 12px;
    }

    .sf-sku-card__price {
      display: block;
      margin-top: 14px;
    }

    .sf-product-detail-side {
      align-self: start;
      position: sticky;
      top: 100px;
    }

    .sf-product-detail-side__price {
      display: block;
      font-size: 2rem;
      font-family: var(--font-display);
    }

    .sf-product-detail-side__copy {
      margin-top: 12px;
    }

    @media (max-width: 900px) {
      .sf-product-detail-side {
        position: static;
      }
    }
  `
})
export class ProductDetailPageComponent implements OnInit {
  private readonly api = inject(StorefrontApiService);
  private readonly cartState = inject(StorefrontCartStateService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly session = inject(StorefrontSessionService);

  protected product: StorefrontProductDetail | null = null;
  protected selectedSku: StorefrontSku | null = null;
  protected loading = true;
  protected addingToCart = false;
  protected quantity = 1;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((productId) => {
        void this.loadProduct(productId);
      });
  }

  protected selectSku(sku: StorefrontSku): void {
    this.selectedSku = sku;
    this.actionMessage = null;
  }

  protected availabilityLabel(target: Pick<StorefrontSku, 'availabilityStatus'>): string {
    return formatAvailabilityStatus(target.availabilityStatus);
  }

  protected priceValue(price: string): number {
    return parseMoney(price);
  }

  protected statusClass(status: StorefrontSku['availabilityStatus']): string {
    return statusToneClass(status);
  }

  protected productCoverPath(productName: string): string {
    return storefrontProductCoverPath(productName);
  }

  protected productPriceLabel(): string {
    if (!this.product) {
      return 'Precio por confirmar';
    }

    const range = formatProductPriceRange(this.product);
    return range === 'Precio por confirmar' ? range : `$${range}`;
  }

  protected selectedSkuSummary(): string {
    if (!this.selectedSku) {
      return 'Selecciona una variante para revisar marca, versión y datos de referencia.';
    }

    const fragments = [
      this.selectedSku.brand,
      this.selectedSku.version,
      this.selectedSku.voltage
    ].filter((value): value is string => !!value && value.trim().length > 0);

    return fragments.length > 0
      ? fragments.join(' | ')
      : 'Variante sin datos adicionales registrados.';
  }

  protected async addToCart(): Promise<void> {
    if (!this.selectedSku) {
      return;
    }

    const quantity = Math.max(1, Math.trunc(this.quantity || 1));
    this.quantity = quantity;
    this.addingToCart = true;
    this.actionMessage = null;

    try {
      await this.cartState.setItem(this.selectedSku.id, quantity);
      await this.router.navigate(['/carrito']);
    } catch (error) {
      this.actionMessage = resolveApiErrorMessage(error, 'No se pudo agregar el producto al carrito.');
    } finally {
      this.addingToCart = false;
    }
  }

  private async loadProduct(productId: number): Promise<void> {
    this.loading = true;
    this.product = null;
    this.selectedSku = null;
    this.quantity = 1;
    this.actionMessage = null;
    this.errorMessage = null;

    try {
      if (!Number.isFinite(productId) || productId <= 0) {
        throw new Error('El identificador del producto no es válido.');
      }

      this.product = await firstValueFrom(this.api.getProduct(productId));
      this.selectedSku =
        this.product.skus.find((sku) => sku.canPurchase) ?? this.product.skus[0] ?? null;

      if (!this.selectedSku) {
        this.errorMessage = 'El producto no tiene variantes disponibles para mostrar en este momento.';
        this.product = null;
      }
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo cargar el producto.');
    } finally {
      this.loading = false;
    }
  }
}
