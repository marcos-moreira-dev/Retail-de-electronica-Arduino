import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { StorefrontCategorySummary } from '../../core/api/storefront-api.models';
import { StorefrontAssetPlaceholderComponent } from './storefront-asset-placeholder.component';
import { storefrontCategoryCoverPath } from '../utils/storefront-format.utils';

@Component({
  selector: 'app-storefront-category-card',
  imports: [RouterLink, StorefrontAssetPlaceholderComponent],
  template: `
    <article class="sf-card sf-category-card">
      <app-storefront-asset-placeholder
        [title]="'Visual de categoría ' + category().name"
        [path]="categoryCoverPath(category().name)"
        size="landscape"
      />

      <div class="sf-category-card__meta">
        <span class="sf-badge">{{ category().name }}</span>
        <span class="sf-chip">{{ category().productCount }} productos</span>
      </div>

      <p class="sf-copy">{{ description() }}</p>

      <div class="sf-category-card__actions">
        <a class="sf-button sf-button--secondary" routerLink="/catalogo">{{ ctaLabel() }}</a>
      </div>
    </article>
  `,
  styles: `
    .sf-category-card {
      display: grid;
      gap: 16px;
    }

    .sf-category-card__meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .sf-category-card__actions {
      display: flex;
      justify-content: flex-end;
    }
  `
})
export class StorefrontCategoryCardComponent {
  readonly category = input.required<StorefrontCategorySummary>();
  readonly description = input('Ingresa al catálogo para revisar productos publicados y variantes de esta familia.');
  readonly ctaLabel = input('Explorar');

  protected categoryCoverPath(categoryName: string): string {
    return storefrontCategoryCoverPath(categoryName);
  }
}
