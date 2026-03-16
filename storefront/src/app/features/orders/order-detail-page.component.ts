import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { distinctUntilChanged, map, skip } from 'rxjs';
import { StorefrontOrder } from '../../core/api/storefront-api.models';
import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';
import { StorefrontAssetPlaceholderComponent } from '../../shared/ui/storefront-asset-placeholder.component';
import { StorefrontAuthRequiredComponent } from '../../shared/ui/storefront-auth-required.component';
import { StorefrontOrdersFacade } from './storefront-orders.facade';

@Component({
  selector: 'app-order-detail-page',
  imports: [
    CommonModule,
    RouterLink,
    CurrencyPipe,
    DatePipe,
    StorefrontAuthRequiredComponent,
    StorefrontAssetPlaceholderComponent
  ],
  template: `
    <section class="sf-section">
      <div class="sf-container" *ngIf="!session.isAuthenticated()">
        <app-storefront-auth-required
          title="Inicia sesión para abrir la orden"
          description="El detalle de la orden web solo se muestra a la cuenta del comprador asociada a esa compra."
        />
      </div>

      <div class="sf-container sf-grid" *ngIf="session.isAuthenticated() && loading">
        <article class="sf-card sf-state-card">
          <h1 class="sf-state-card__title">Cargando orden...</h1>
          <p class="sf-state-card__copy">Estamos consultando el detalle de la orden registrada.</p>
        </article>
      </div>

      <div class="sf-container sf-grid" *ngIf="session.isAuthenticated() && !loading && errorMessage">
        <article class="sf-card sf-state-card">
          <app-storefront-asset-placeholder
            title="No se pudo abrir la orden"
            path="storefront/public/images/empty-states/orders-empty.svg"
            size="landscape"
            fit="contain"
          />
          <h1 class="sf-state-card__title">No se pudo abrir la orden</h1>
          <p class="sf-state-card__copy">{{ errorMessage }}</p>
          <a class="sf-button sf-button--secondary" routerLink="/ordenes">Volver</a>
        </article>
      </div>

      <div class="sf-container sf-grid sf-grid-2" *ngIf="session.isAuthenticated() && !loading && order">
        <article class="sf-card sf-order-detail-main">
          <span class="sf-eyebrow">Detalle de orden</span>
          <h1 class="sf-title">{{ order.publicCode }}</h1>
          <p class="sf-copy">
            Creada {{ order.createdAt | date: 'medium' }} - {{ orderStatusLabel() }}
          </p>

          <div class="sf-chip-row sf-section-note">
            <span class="sf-chip">{{ shippingTypeLabel() }}</span>
            <span class="sf-chip">{{ shippingStatusLabel() }}</span>
            <span class="sf-chip">{{ totalValue() | currency: 'USD' }}</span>
          </div>

          <div class="sf-card-list sf-section-note">
            <article class="sf-card sf-order-detail-note-card">
              <strong>Entrega estimada</strong>
              <p class="sf-copy" style="margin-top: 12px;">
                {{ order.shipping.estimatedDelivery.label }}
              </p>
            </article>

            <article class="sf-card sf-order-detail-note-card">
              <strong>Datos de envío</strong>
              <p class="sf-copy" style="margin-top: 12px;">
                {{ order.shipping.address || 'Retiro en tienda' }}<br />
                {{ order.shipping.reference || 'Sin referencia' }}<br />
                {{ order.shipping.contact || order.customer.phone || 'Sin teléfono' }}
              </p>
            </article>
          </div>
        </article>

        <article class="sf-card sf-order-detail-side">
          <span class="sf-kicker">Items</span>
          <div class="sf-card-list sf-section-note">
            <div *ngFor="let item of order.items" class="sf-summary-row">
              <div>
                <strong>{{ item.productName }}</strong>
                <p class="sf-copy">{{ item.skuCode }} - Cantidad {{ item.quantity }}</p>
              </div>
              <strong>{{ priceValue(item.subtotal) | currency: 'USD' }}</strong>
            </div>
          </div>

          <hr class="sf-divider" />

            <div class="sf-summary-rows">
              <div class="sf-summary-row">
                <span class="sf-copy">Subtotal</span>
                <strong>{{ priceValue(order.totals.subtotal) | currency: 'USD' }}</strong>
              </div>
              <div class="sf-summary-row">
                <span class="sf-copy">Costo de envío</span>
                <strong>{{ priceValue(order.totals.shippingCost) | currency: 'USD' }}</strong>
              </div>
              <div class="sf-summary-row sf-summary-row--total">
                <span class="sf-copy">Total</span>
                <strong>{{ priceValue(order.totals.total) | currency: 'USD' }}</strong>
              </div>
          </div>

          <div class="sf-inline-actions" style="margin-top: 24px;">
            <a class="sf-button sf-button--secondary" routerLink="/ordenes">Volver</a>
            <a class="sf-button sf-button--secondary" [routerLink]="['/ordenes', order.publicCode, 'tracking']">
              Ver tracking
            </a>
            <a class="sf-button sf-button--primary" [href]="order.downloadUrl" target="_blank" rel="noreferrer">
              Descargar HTML
            </a>
            <a class="sf-button sf-button--primary" [href]="order.pdfDownloadUrl" target="_blank" rel="noreferrer">
              Descargar PDF
            </a>
          </div>
        </article>
      </div>
    </section>
  `,
  styles: `
    .sf-order-detail-main,
    .sf-order-detail-side {
      align-self: start;
    }

    .sf-order-detail-note-card {
      background: var(--sf-surface-alt);
    }

    @media (max-width: 640px) {
      .sf-order-detail-side .sf-inline-actions .sf-button {
        width: 100%;
      }
    }
  `
})
export class OrderDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ordersFacade = inject(StorefrontOrdersFacade);

  protected readonly session = inject(StorefrontSessionService);

  protected order: StorefrontOrder | null = null;
  protected loading = true;
  protected errorMessage: string | null = null;

  async ngOnInit(): Promise<void> {
    if (!this.session.isAuthenticated()) {
      this.loading = false;
      return;
    }

    await this.loadOrder(this.route.snapshot.paramMap.get('publicCode') ?? '');

    this.route.paramMap
      .pipe(
        map((params) => params.get('publicCode') ?? ''),
        distinctUntilChanged(),
        skip(1),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((publicCode) => {
        void this.loadOrder(publicCode);
      });
  }

  protected priceValue(value: string | null): number {
    return this.ordersFacade.moneyValue(value);
  }

  protected totalValue(): number {
    return this.ordersFacade.totalValue(this.order);
  }

  protected orderStatusLabel(): string {
    return this.ordersFacade.orderStatusLabel(this.order);
  }

  protected shippingTypeLabel(): string {
    return this.ordersFacade.shippingTypeLabel(this.order);
  }

  protected shippingStatusLabel(): string {
    return this.ordersFacade.shippingStatusLabel(this.order);
  }

  private async loadOrder(publicCode: string): Promise<void> {
    this.loading = true;
    this.order = null;
    this.errorMessage = null;

    try {
      this.order = await this.ordersFacade.loadOrder(publicCode);
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo cargar el detalle de la orden.');
    } finally {
      this.loading = false;
    }
  }
}
