import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { RouterLink } from '@angular/router';
import { distinctUntilChanged, map, skip } from 'rxjs';
import { StorefrontOrderTracking } from '../../core/api/storefront-api.models';
import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';
import { StorefrontAssetPlaceholderComponent } from '../../shared/ui/storefront-asset-placeholder.component';
import { StorefrontAuthRequiredComponent } from '../../shared/ui/storefront-auth-required.component';
import { StorefrontTimelineStepComponent } from '../../shared/ui/storefront-timeline-step.component';
import { StorefrontOrdersFacade } from './storefront-orders.facade';

@Component({
  selector: 'app-order-tracking-page',
  imports: [
    CommonModule,
    RouterLink,
    StorefrontAuthRequiredComponent,
    StorefrontAssetPlaceholderComponent,
    StorefrontTimelineStepComponent
  ],
  template: `
    <section class="sf-section">
      <div class="sf-container" *ngIf="!session.isAuthenticated()">
        <app-storefront-auth-required
          title="Inicia sesión para ver el seguimiento"
          description="El seguimiento de la orden está disponible para la cuenta del comprador asociada a esa compra."
        />
      </div>

      <div class="sf-container" *ngIf="session.isAuthenticated()">
        <div class="sf-toolbar">
          <div>
            <div class="sf-eyebrow">Tracking</div>
            <h1 class="sf-title">Seguimiento de {{ tracking?.publicCode || publicCode }}</h1>
          </div>
        </div>

        <article class="sf-card sf-state-card" *ngIf="loading && !errorMessage">
          <h2 class="sf-state-card__title">Cargando seguimiento...</h2>
          <p class="sf-state-card__copy">Estamos consultando el estado más reciente de la orden.</p>
        </article>

        <div class="sf-alert sf-alert--error" *ngIf="errorMessage">{{ errorMessage }}</div>

        <article class="sf-card" *ngIf="!loading && tracking">
          <div class="sf-chip-row">
            <span class="sf-chip">{{ orderStatusLabel() }}</span>
            <span class="sf-chip">{{ shippingStatusLabel() }}</span>
            <span class="sf-chip">{{ tracking.shipping.estimatedDelivery.label }}</span>
          </div>
          <div class="sf-surface-note sf-section-note">
            <strong>Seguimiento operativo</strong>
            <p class="sf-copy">
              Este timeline resume los hitos registrados para tu orden y te ayuda a entender su avance actual.
            </p>
          </div>
          <div class="sf-inline-actions" style="margin-top: 18px;">
            <a class="sf-button sf-button--secondary" [routerLink]="['/ordenes', tracking.publicCode]">
              Volver al detalle
            </a>
            <a class="sf-button sf-button--secondary" routerLink="/ordenes">Ver historial</a>
          </div>
        </article>

        <div class="sf-grid" style="margin-top: 20px;" *ngIf="!loading && tracking?.timeline?.length; else emptyState">
          <app-storefront-timeline-step
            *ngFor="let step of tracking?.timeline; let i = index"
            [step]="step"
            [index]="i + 1"
            pendingLabel="Pendiente"
            completedCopy="Paso completado dentro del flujo operativo de la orden."
            pendingCopy="Este hito aún no se registra para la orden."
          />
        </div>

        <ng-template #emptyState>
          <article class="sf-card sf-state-card" *ngIf="!loading && !errorMessage">
            <app-storefront-asset-placeholder
              title="Tracking sin eventos"
              path="storefront/public/images/empty-states/orders-empty.svg"
              size="landscape"
              fit="contain"
            />
            <h2 class="sf-state-card__title">No hay eventos para mostrar</h2>
            <p class="sf-state-card__copy">
              Cuando la orden avance en operación, el timeline aparecerá aquí.
            </p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
export class OrderTrackingPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ordersFacade = inject(StorefrontOrdersFacade);

  protected readonly session = inject(StorefrontSessionService);

  protected tracking: StorefrontOrderTracking | null = null;
  protected publicCode = 'WEB-000000';
  protected loading = false;
  protected errorMessage: string | null = null;

  async ngOnInit(): Promise<void> {
    if (!this.session.isAuthenticated()) {
      return;
    }

    this.publicCode = this.route.snapshot.paramMap.get('publicCode') ?? 'WEB-000000';
    await this.loadTracking(this.publicCode);

    this.route.paramMap
      .pipe(
        map((params) => params.get('publicCode') ?? 'WEB-000000'),
        distinctUntilChanged(),
        skip(1),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((publicCode) => {
        this.publicCode = publicCode;
        void this.loadTracking(publicCode);
      });
  }

  protected orderStatusLabel(): string {
    return this.ordersFacade.orderStatusLabel(this.tracking);
  }

  protected shippingStatusLabel(): string {
    return this.ordersFacade.shippingStatusLabel(this.tracking);
  }

  private async loadTracking(publicCode: string): Promise<void> {
    this.loading = true;
    this.tracking = null;
    this.errorMessage = null;

    try {
      this.tracking = await this.ordersFacade.loadTracking(publicCode);
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo cargar el tracking.');
    } finally {
      this.loading = false;
    }
  }
}
