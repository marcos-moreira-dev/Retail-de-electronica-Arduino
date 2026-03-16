import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { StorefrontOrder } from '../../core/api/storefront-api.models';
import { formatOrderStatus, parseMoney, statusToneClass } from '../utils/storefront-format.utils';

@Component({
  selector: 'app-storefront-order-card',
  imports: [CommonModule, CurrencyPipe, RouterLink],
  template: `
    <article class="sf-card sf-order-card">
      <div class="sf-order-card__head">
        <strong class="sf-order-card__code">{{ order().publicCode }}</strong>
        <span class="sf-status-pill" [ngClass]="orderTone()">{{ orderStatusLabel() }}</span>
      </div>

      <p class="sf-copy">{{ order().shipping.estimatedDelivery.label }}</p>

      <div class="sf-order-card__footer">
        <strong>{{ totalValue() | currency: 'USD' }}</strong>
        <div class="sf-inline-actions">
          <a class="sf-button sf-button--secondary" [routerLink]="['/ordenes', order().publicCode]">Detalle</a>
          <a class="sf-button sf-button--secondary" [routerLink]="['/ordenes', order().publicCode, 'tracking']">
            Tracking
          </a>
        </div>
      </div>
    </article>
  `,
  styles: `
    .sf-order-card {
      display: grid;
      gap: 14px;
    }

    .sf-order-card__head,
    .sf-order-card__footer {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: center;
      flex-wrap: wrap;
    }

    .sf-order-card__code {
      font-family: var(--font-mono);
    }

    .sf-order-card__footer .sf-inline-actions {
      justify-content: flex-end;
    }

    @media (max-width: 640px) {
      .sf-order-card__footer {
        align-items: stretch;
      }

      .sf-order-card__footer .sf-inline-actions {
        width: 100%;
        justify-content: stretch;
      }

      .sf-order-card__footer .sf-inline-actions .sf-button {
        flex: 1 1 180px;
      }
    }
  `
})
export class StorefrontOrderCardComponent {
  readonly order = input.required<StorefrontOrder>();

  protected orderStatusLabel(): string {
    return formatOrderStatus(this.order().status);
  }

  protected orderTone(): string {
    return statusToneClass(this.order().status);
  }

  protected totalValue(): number {
    return parseMoney(this.order().totals.total);
  }
}
