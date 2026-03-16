import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StorefrontOrder } from '../../core/api/storefront-api.models';
import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';
import { StorefrontAssetPlaceholderComponent } from '../../shared/ui/storefront-asset-placeholder.component';
import { StorefrontAuthRequiredComponent } from '../../shared/ui/storefront-auth-required.component';
import { StorefrontOrderCardComponent } from '../../shared/ui/storefront-order-card.component';
import { StorefrontOrdersFacade } from './storefront-orders.facade';

@Component({
  selector: 'app-orders-page',
  imports: [
    CommonModule,
    RouterLink,
    StorefrontAuthRequiredComponent,
    StorefrontAssetPlaceholderComponent,
    StorefrontOrderCardComponent
  ],
  template: `
    <section class="sf-section">
      <div class="sf-container" *ngIf="!session.isAuthenticated()">
        <app-storefront-auth-required
          title="Inicia sesión para ver tus órdenes"
          description="El historial de órdenes queda asociado a tu cuenta del comprador y te permite revisar detalle y seguimiento."
        />
      </div>

      <div class="sf-container" *ngIf="session.isAuthenticated()">
        <div class="sf-toolbar">
          <div>
            <div class="sf-eyebrow">Órdenes</div>
            <h1 class="sf-title">Historial del comprador</h1>
          </div>
        </div>

        <div class="sf-alert sf-alert--error" *ngIf="errorMessage">{{ errorMessage }}</div>

        <div class="sf-grid" *ngIf="orders.length > 0; else emptyState">
          <app-storefront-order-card *ngFor="let order of orders" [order]="order" />
        </div>

        <ng-template #emptyState>
          <article class="sf-card sf-state-card">
            <app-storefront-asset-placeholder
              title="Historial sin ordenes"
              path="storefront/public/images/empty-states/orders-empty.svg"
              size="landscape"
              fit="contain"
            />
            <h2 class="sf-state-card__title">Todavía no hay órdenes web</h2>
            <p class="sf-state-card__copy">
              Cuando completes un checkout desde el carrito, el historial aparecerá aquí.
            </p>
            <div class="sf-inline-actions">
              <a class="sf-button sf-button--primary" routerLink="/catalogo">Explorar catálogo</a>
            </div>
          </article>
        </ng-template>

        <div class="sf-inline-actions" style="margin-top: 24px;" *ngIf="totalPages > 1">
          <button
            class="sf-button sf-button--secondary"
            type="button"
            [disabled]="page <= 1"
            (click)="goToPage(page - 1)"
          >
            Página anterior
          </button>
          <span class="sf-chip">Página {{ page }} de {{ totalPages }}</span>
          <button
            class="sf-button sf-button--secondary"
            type="button"
            [disabled]="page >= totalPages"
            (click)="goToPage(page + 1)"
          >
            Siguiente página
          </button>
        </div>
      </div>
    </section>
  `
})
export class OrdersPageComponent implements OnInit {
  private readonly ordersFacade = inject(StorefrontOrdersFacade);

  protected readonly session = inject(StorefrontSessionService);

  protected orders: StorefrontOrder[] = [];
  protected page = 1;
  protected totalPages = 1;
  protected errorMessage: string | null = null;

  async ngOnInit(): Promise<void> {
    if (!this.session.isAuthenticated()) {
      return;
    }

    await this.loadOrders();
  }

  protected async goToPage(page: number): Promise<void> {
    this.page = page;
    await this.loadOrders();
  }

  protected orderStatusLabel(order: StorefrontOrder): string {
    return this.ordersFacade.orderStatusLabel(order);
  }

  protected totalValue(order: StorefrontOrder): number {
    return this.ordersFacade.totalValue(order);
  }

  private async loadOrders(): Promise<void> {
    this.errorMessage = null;

    try {
      const response = await this.ordersFacade.loadOrders(this.page, 10);
      this.orders = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudieron cargar las órdenes.');
    }
  }
}
