import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { StorefrontProductListItem } from '../../core/api/storefront-api.models';
import { StorefrontAssetPlaceholderComponent } from './storefront-asset-placeholder.component';
import {
  formatAvailabilityStatus,
  formatProductPriceRange,
  statusToneClass,
  storefrontProductCoverPath
} from '../utils/storefront-format.utils';

@Component({
  selector: 'app-storefront-product-card',
  imports: [CommonModule, RouterLink, StorefrontAssetPlaceholderComponent],
  template: `
    <article class="sf-card sf-product-card">
      <app-storefront-asset-placeholder
        [title]="'Imagen principal de ' + product().name"
        [path]="productCoverPath(product().name)"
        size="square"
      />

      <div class="sf-product-card__meta">
        <span class="sf-badge">{{ product().category.name }}</span>
        <span class="sf-status-pill" [ngClass]="availabilityTone(product())">
          {{ availabilityLabel(product()) }}
        </span>
      </div>

      <h3 class="sf-product-card__title">{{ product().name }}</h3>
      <p class="sf-copy">
        {{ product().description || fallbackDescription() }}
      </p>

      <div class="sf-chip-row sf-product-card__chips">
        <span class="sf-chip">{{ priceLabel(product()) }}</span>
        <span class="sf-chip">{{ product().skuCount }} variantes</span>
      </div>

      <div class="sf-product-card__actions">
        <a class="sf-button sf-button--secondary" [routerLink]="['/productos', product().id]">
          {{ ctaLabel() }}
        </a>
      </div>
    </article>
  `,
  styles: `
    .sf-product-card {
      display: grid;
      gap: 16px;
    }

    .sf-product-card__meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .sf-product-card__title {
      margin: 0;
      font-family: var(--font-display);
      font-size: 1.2rem;
      line-height: 1.2;
    }

    .sf-product-card__chips {
      margin-top: 2px;
    }

    .sf-product-card__actions {
      display: flex;
      justify-content: flex-end;
      margin-top: 2px;
    }

    .sf-product-card__actions .sf-button {
      min-width: 148px;
    }

    @media (max-width: 640px) {
      .sf-product-card__actions {
        justify-content: stretch;
      }

      .sf-product-card__actions .sf-button {
        width: 100%;
      }
    }
  `
})
export class StorefrontProductCardComponent {
  readonly product = input.required<StorefrontProductListItem>();
  readonly ctaLabel = input('Ver detalle');
  readonly fallbackDescription = input('Producto publicado sin descripción comercial.');

  protected availabilityLabel(product: StorefrontProductListItem): string {
    return formatAvailabilityStatus(product.availabilityStatus);
  }

  protected availabilityTone(product: StorefrontProductListItem): string {
    return statusToneClass(product.availabilityStatus);
  }

  protected priceLabel(product: StorefrontProductListItem): string {
    const price = formatProductPriceRange(product);
    return price === 'Precio por confirmar' ? price : `$${price}`;
  }

  protected productCoverPath(productName: string): string {
    return storefrontProductCoverPath(productName);
  }
}
