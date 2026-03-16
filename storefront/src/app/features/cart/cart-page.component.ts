import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { StorefrontCartStateService } from '../../core/cart/storefront-cart.state.service';
import { StorefrontCartItem } from '../../core/api/storefront-api.models';
import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';
import { StorefrontAssetPlaceholderComponent } from '../../shared/ui/storefront-asset-placeholder.component';
import { StorefrontAuthRequiredComponent } from '../../shared/ui/storefront-auth-required.component';
import {
  formatAvailabilityStatus,
  parseMoney,
  statusToneClass
} from '../../shared/utils/storefront-format.utils';

@Component({
  selector: 'app-cart-page',
  imports: [
    CommonModule,
    RouterLink,
    CurrencyPipe,
    StorefrontAuthRequiredComponent,
    StorefrontAssetPlaceholderComponent
  ],
  template: `
    <section class="sf-section">
      <div class="sf-container" *ngIf="!session.isAuthenticated()">
        <app-storefront-auth-required
          title="Inicia sesión para revisar tu carrito"
          description="Tu carrito queda vinculado a tu cuenta para conservar productos, cantidades y el avance hacia checkout."
        />
      </div>

      <div class="sf-container sf-grid sf-grid-2" *ngIf="session.isAuthenticated()">
        <div class="sf-grid">
          <div class="sf-alert sf-alert--error" *ngIf="errorMessage">{{ errorMessage }}</div>

          <article class="sf-card sf-state-card" *ngIf="cartState.loading() && !cartState.cart()">
            <h1 class="sf-state-card__title">Cargando carrito...</h1>
            <p class="sf-state-card__copy">Estamos preparando el resumen actual de tu compra.</p>
          </article>

          <article class="sf-card sf-state-card" *ngIf="!cartState.loading() && items.length === 0">
            <app-storefront-asset-placeholder
              title="Carrito vacio"
              path="storefront/public/images/empty-states/cart-empty.svg"
              size="landscape"
              fit="contain"
            />
            <h1 class="sf-state-card__title">Tu carrito está vacío</h1>
            <p class="sf-state-card__copy">
              Agrega productos publicados desde el catálogo para continuar al resumen de compra.
            </p>
            <div class="sf-inline-actions">
              <a class="sf-button sf-button--primary" routerLink="/catalogo">Explorar catálogo</a>
            </div>
          </article>

          <article class="sf-card" *ngFor="let item of items">
            <div style="display: flex; justify-content: space-between; gap: 14px; align-items: start;">
              <div>
                <h2 style="margin: 0 0 8px; font-family: var(--font-display); font-size: 1.3rem;">
                  {{ item.product.name }}
                </h2>
                <p class="sf-copy">
                  {{ item.skuCode }}
                  <span *ngIf="item.brand"> - {{ item.brand }}</span>
                  <span *ngIf="item.version"> - {{ item.version }}</span>
                </p>
              </div>
              <span class="sf-status-pill" [ngClass]="statusClass(item.availabilityStatus)">
                {{ availabilityLabel(item) }}
              </span>
            </div>

            <div class="sf-inline-actions" style="margin-top: 18px;">
              <div class="sf-quantity-control">
                <button
                  type="button"
                  (click)="decrement(item)"
                  [disabled]="cartState.loading()"
                  [attr.aria-label]="'Reducir cantidad de ' + item.product.name"
                >
                  -
                </button>
                <strong>{{ item.quantity }}</strong>
                <button
                  type="button"
                  (click)="increment(item)"
                  [disabled]="cartState.loading()"
                  [attr.aria-label]="'Aumentar cantidad de ' + item.product.name"
                >
                  +
                </button>
              </div>
              <button
                class="sf-button sf-button--secondary"
                type="button"
                (click)="remove(item)"
                [disabled]="cartState.loading()"
              >
                Eliminar
              </button>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 16px;">
              <span class="sf-copy">
                Disponible para checkout: {{ item.canCheckout ? 'Sí' : 'No' }} | Disponibilidad comercial:
                {{ availabilityLabel(item) }}
              </span>
              <strong>{{ priceValue(item.subtotal) | currency: 'USD' }}</strong>
            </div>
          </article>
        </div>

        <aside class="sf-card">
          <span class="sf-kicker">Resumen</span>
          <h1 class="sf-title" style="font-size: 2rem;">Tu carrito</h1>
          <ul class="sf-list">
            <li>Revisa cantidades y variantes antes de continuar</li>
            <li>Los precios mostrados son de referencia comercial</li>
            <li>El siguiente paso genera una orden web con retiro o envío</li>
          </ul>
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 22px;">
            <span class="sf-copy">Items</span>
            <span class="sf-copy" style="display:none">Productos</span>
            <strong>{{ cartState.totalItems() }}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 14px;">
            <span class="sf-copy">Subtotal estimado</span>
            <strong>{{ subtotal | currency: 'USD' }}</strong>
          </div>
          <div class="sf-alert sf-alert--warn" style="margin-top: 18px;" *ngIf="checkoutBlockedMessage">
            {{ checkoutBlockedMessage }}
          </div>
          <div class="sf-inline-actions" style="margin-top: 24px;">
            <a
              class="sf-button sf-button--primary"
              routerLink="/checkout"
              *ngIf="items.length > 0 && !checkoutBlockedMessage; else disabledContinue"
            >
              Continuar al checkout
            </a>
            <ng-template #disabledContinue>
              <button class="sf-button sf-button--primary" type="button" disabled aria-disabled="true">
                Continuar al checkout
              </button>
            </ng-template>
            <button
              class="sf-button sf-button--danger"
              type="button"
              (click)="clear()"
              [disabled]="items.length === 0 || cartState.loading()"
            >
              Vaciar
            </button>
          </div>
        </aside>
      </div>
    </section>
  `
})
export class CartPageComponent {
  protected readonly session = inject(StorefrontSessionService);
  protected readonly cartState = inject(StorefrontCartStateService);

  protected errorMessage: string | null = null;

  protected get items(): StorefrontCartItem[] {
    return this.cartState.cart()?.items ?? [];
  }

  protected get subtotal(): number {
    return parseMoney(this.cartState.cart()?.totals.subtotal);
  }

  /**
   * Bloquea el avance al checkout cuando al menos una linea ya fue marcada por el backend como no
   * elegible para compra, evitando que el usuario descubra la restriccion demasiado tarde.
   */
  protected get checkoutBlockedMessage(): string | null {
    if (this.items.length === 0) {
      return null;
    }

    const blockedItems = this.items.filter((item) => !item.canCheckout);
    if (blockedItems.length === 0) {
      return null;
    }

    if (blockedItems.length === 1) {
      return `El item ${blockedItems[0].skuCode} no esta disponible para checkout. Ajusta el carrito antes de continuar.`;
    }

    return 'Hay items no elegibles para checkout. Ajusta el carrito antes de continuar.';
  }

  protected availabilityLabel(item: StorefrontCartItem): string {
    return formatAvailabilityStatus(item.availabilityStatus);
  }

  protected priceValue(value: string | null): number {
    return parseMoney(value);
  }

  protected statusClass(status: StorefrontCartItem['availabilityStatus']): string {
    return statusToneClass(status);
  }

  protected async decrement(item: StorefrontCartItem): Promise<void> {
    if (item.quantity <= 1) {
      await this.remove(item);
      return;
    }

    await this.updateItem(item, item.quantity - 1);
  }

  protected async increment(item: StorefrontCartItem): Promise<void> {
    await this.updateItem(item, item.quantity + 1);
  }

  protected async remove(item: StorefrontCartItem): Promise<void> {
    this.errorMessage = null;

    if (!this.confirmAction(`Quitaremos ${item.product.name} de tu carrito. ¿Quieres continuar?`)) {
      return;
    }

    try {
      await this.cartState.removeItem(item.skuId);
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo quitar el item del carrito.');
    }
  }

  protected async clear(): Promise<void> {
    this.errorMessage = null;

    if (!this.confirmAction('Vaciar el carrito quitara todos los productos actuales. ¿Quieres continuar?')) {
      return;
    }

    try {
      await this.cartState.clear();
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo vaciar el carrito.');
    }
  }

  private async updateItem(item: StorefrontCartItem, quantity: number): Promise<void> {
    this.errorMessage = null;

    try {
      await this.cartState.setItem(item.skuId, quantity);
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo actualizar la cantidad.');
    }
  }

  private confirmAction(message: string): boolean {
    if (typeof globalThis.confirm !== 'function') {
      return true;
    }

    try {
      return globalThis.confirm(message);
    } catch {
      return true;
    }
  }
}
