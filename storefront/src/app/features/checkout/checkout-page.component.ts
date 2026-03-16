import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import {
  CheckoutSimulation,
  ShippingType,
  StorefrontCustomerAddress
} from '../../core/api/storefront-api.models';
import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import { StorefrontCartStateService } from '../../core/cart/storefront-cart.state.service';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';
import { StorefrontAssetPlaceholderComponent } from '../../shared/ui/storefront-asset-placeholder.component';
import { StorefrontAuthRequiredComponent } from '../../shared/ui/storefront-auth-required.component';
import { formatShippingType, parseMoney } from '../../shared/utils/storefront-format.utils';
import {
  StorefrontCheckoutContext,
  StorefrontCheckoutFacade
} from './storefront-checkout.facade';
import { StorefrontCheckoutFlowFacade } from './storefront-checkout-flow.facade';

@Component({
  selector: 'app-checkout-page',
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
      <div class="sf-container" *ngIf="!session.isAuthenticated()">
        <app-storefront-auth-required
          title="Inicia sesión para continuar con el checkout"
          description="La orden web, las direcciones y el historial quedan asociados a tu cuenta del comprador."
        />
      </div>

      <div class="sf-container" *ngIf="session.isAuthenticated() && items.length === 0">
        <article class="sf-card sf-state-card">
          <app-storefront-asset-placeholder
            title="Checkout sin items"
            path="storefront/public/images/empty-states/cart-empty.svg"
            size="landscape"
            fit="contain"
          />
          <h1 class="sf-state-card__title">No hay items para procesar</h1>
          <p class="sf-state-card__copy">
            Agrega productos al carrito antes de preparar la orden web.
          </p>
          <div class="sf-inline-actions">
            <a class="sf-button sf-button--primary" routerLink="/catalogo">Volver al catálogo</a>
          </div>
        </article>
      </div>

      <div class="sf-container sf-grid sf-grid-2" *ngIf="session.isAuthenticated() && items.length > 0">
        <article class="sf-card sf-checkout-main">
          <span class="sf-eyebrow">Checkout</span>
          <h1 class="sf-title">Contacto, entrega y confirmación</h1>
          <p class="sf-copy">
            Completa los datos necesarios, revisa el resumen y confirma la orden web cuando todo esté correcto.
          </p>

          <div class="sf-chip-row" style="margin-top: 18px;">
            <span class="sf-chip">1. Datos de contacto</span>
            <span class="sf-chip">2. Entrega o retiro</span>
            <span class="sf-chip">3. Revisión final</span>
          </div>

          <div class="sf-grid sf-section-note">
            <label class="sf-field">
              <span>Tipo de entrega</span>
              <select [(ngModel)]="shippingType" name="shippingType" (ngModelChange)="onFormChanged()">
                <option [ngValue]="'ENVIO'">Envío</option>
                <option [ngValue]="'RETIRO'">Retiro en tienda</option>
              </select>
            </label>

            <label class="sf-field">
              <span>Teléfono de contacto</span>
              <input
                [(ngModel)]="contactPhone"
                name="contactPhone"
                placeholder="0999999999"
                (ngModelChange)="onFormChanged()"
              />
            </label>

            <ng-container *ngIf="shippingType === 'ENVIO'">
              <article class="sf-card sf-state-card sf-checkout-state-card" *ngIf="addresses.length === 0">
                <app-storefront-asset-placeholder
                  title="Sin direcciones guardadas para envío"
                  path="storefront/public/images/empty-states/address-empty.svg"
                  size="landscape"
                  fit="contain"
                />
                <h2 class="sf-state-card__title" style="font-size: 1.3rem;">Aún no tienes direcciones guardadas</h2>
                <p class="sf-state-card__copy">
                  Puedes escribir la dirección manualmente ahora o completar tu libreta para futuros checkouts.
                </p>
                <div class="sf-inline-actions">
                  <a class="sf-button sf-button--secondary" routerLink="/cuenta/direcciones">
                    Abrir libreta de direcciones
                  </a>
                </div>
              </article>

              <label class="sf-field" *ngIf="addresses.length > 0">
                <span>Dirección guardada</span>
                <select
                  [(ngModel)]="selectedAddressId"
                  name="selectedAddressId"
                  (ngModelChange)="onFormChanged()"
                >
                    <option [ngValue]="null">Usar dirección manual</option>
                    <option *ngFor="let address of addresses" [ngValue]="address.id">
                      {{ address.label || 'Dirección' }} | {{ address.address }}
                    </option>
                  </select>
                </label>

              <label class="sf-field" *ngIf="selectedAddressId === null">
                <span>Dirección manual</span>
                <textarea
                  [(ngModel)]="manualAddress"
                  name="manualAddress"
                  placeholder="Ciudad, sector, calle y referencia base"
                  (ngModelChange)="onFormChanged()"
                ></textarea>
              </label>

              <label class="sf-field">
                <span>Referencia</span>
                <input
                  [(ngModel)]="reference"
                  name="reference"
                  placeholder="Casa esquinera, local, oficina..."
                  (ngModelChange)="onFormChanged()"
                />
              </label>
            </ng-container>

            <label class="sf-field">
              <span>Notas para la orden</span>
              <textarea
                [(ngModel)]="notes"
                name="notes"
                placeholder="Horario de entrega, observaciones, etc."
                (ngModelChange)="onFormChanged()"
              ></textarea>
            </label>
          </div>

          <div class="sf-surface-note" style="margin-top: 20px;" *ngIf="shippingType === 'ENVIO'">
            <strong>Entrega coordinada</strong>
            <p class="sf-copy">
              Para envío se requiere un teléfono de contacto y una dirección válida antes de simular la orden.
            </p>
          </div>

          <div class="sf-surface-note" style="margin-top: 20px;" *ngIf="shippingType === 'RETIRO'">
            <strong>Retiro en tienda</strong>
            <p class="sf-copy">
              Para retiro en tienda solo necesitamos confirmar el contacto y las notas necesarias del pedido.
            </p>
          </div>

          <div class="sf-alert sf-alert--error" *ngIf="errorMessage">{{ errorMessage }}</div>
        </article>

        <aside class="sf-card sf-checkout-side">
          <span class="sf-kicker">Orden web</span>
          <div class="sf-card-list">
            <article class="sf-card sf-checkout-item-card" *ngFor="let item of items">
              <strong>{{ item.product.name }}</strong>
              <p class="sf-copy sf-checkout-item-card__copy">
                {{ item.skuCode }} | Cantidad {{ item.quantity }}
              </p>
              <strong class="sf-checkout-item-card__price">
                {{ priceValue(item.subtotal) | currency: 'USD' }}
              </strong>
            </article>
          </div>

          <hr class="sf-divider" />

          <div class="sf-summary-rows">
            <div class="sf-summary-row">
              <span class="sf-copy">Tipo de entrega</span>
              <strong>{{ shippingTypeLabel() }}</strong>
            </div>
            <div class="sf-summary-row">
              <span class="sf-copy">Subtotal</span>
              <strong>{{ displayedSubtotal() | currency: 'USD' }}</strong>
            </div>
            <div class="sf-summary-row">
              <span class="sf-copy">Items</span>
              <strong>{{ cartState.totalItems() }}</strong>
            </div>
          <div
            *ngIf="simulation"
            class="sf-summary-row"
          >
            <span class="sf-copy">Envío</span>
            <strong>{{ simulationShippingCost() | currency: 'USD' }}</strong>
          </div>
          <div
            *ngIf="simulation"
            class="sf-summary-row sf-summary-row--total"
          >
            <span class="sf-copy">Total simulado</span>
            <strong>{{ simulationTotal() | currency: 'USD' }}</strong>
          </div>
          </div>

          <article class="sf-card sf-checkout-result-card" *ngIf="simulation">
            <strong style="display:block;">Preconfirmacion {{ simulation.simulationId }}</strong>
            <p class="sf-copy" style="margin-top: 10px;">
              {{ simulation.shipping.estimatedDelivery.label }}
            </p>
            <p class="sf-copy" style="margin-top: 10px;">
              {{ simulation.legalDisclaimer }}
            </p>
            <div class="sf-inline-actions" style="margin-top: 14px;">
              <a
                class="sf-button sf-button--secondary"
                [attr.href]="simulation.downloadUrl"
                target="_blank"
                rel="noopener"
              >
                Descargar HTML
              </a>
              <a
                class="sf-button sf-button--secondary"
                [attr.href]="simulation.pdfDownloadUrl"
                target="_blank"
                rel="noopener"
              >
                Descargar PDF
              </a>
            </div>
          </article>

          <div class="sf-alert sf-alert--info" style="margin-top: 20px;" *ngIf="!simulation && simulationReadinessMessage()">
            {{ simulationReadinessMessage() }}
          </div>

          <div class="sf-inline-actions" style="margin-top: 24px;">
            <button
              class="sf-button sf-button--secondary"
              type="button"
              [disabled]="simulating || submitting || !canSimulate()"
              (click)="simulate()"
            >
              {{ simulating ? 'Simulando...' : simulation ? 'Volver a simular' : 'Simular checkout' }}
            </button>
            <button
              class="sf-button sf-button--primary"
              type="button"
              [disabled]="!simulation || simulating || submitting"
              (click)="submit()"
            >
              {{ submitting ? 'Creando orden...' : 'Confirmar orden' }}
            </button>
            <a class="sf-button sf-button--secondary" routerLink="/cuenta/direcciones">
              Gestionar direcciones
            </a>
          </div>
        </aside>
      </div>
    </section>
  `,
  styles: `
    .sf-checkout-main,
    .sf-checkout-side {
      align-self: start;
    }

    .sf-checkout-side {
      position: sticky;
      top: 100px;
    }

    .sf-checkout-state-card,
    .sf-checkout-item-card,
    .sf-checkout-result-card {
      background: var(--sf-surface-alt);
    }

    .sf-checkout-result-card {
      margin-top: 20px;
    }

    .sf-checkout-item-card__copy {
      margin-top: 10px;
    }

    .sf-checkout-item-card__price {
      display: block;
      margin-top: 12px;
    }

    @media (max-width: 900px) {
      .sf-checkout-side {
        position: static;
      }
    }

    @media (max-width: 640px) {
      .sf-checkout-side .sf-inline-actions .sf-button {
        width: 100%;
      }
    }
  `
})
/**
 * Orquesta la simulacion y la confirmacion del checkout evitando reentradas para que una pulsacion
 * repetida no dispare solicitudes duplicadas ni genere ordenes dobles sobre el mismo carrito.
 */
export class CheckoutPageComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly checkoutFacade = inject(StorefrontCheckoutFacade);
  private readonly checkoutFlowFacade = inject(StorefrontCheckoutFlowFacade);

  protected readonly session = inject(StorefrontSessionService);
  protected readonly cartState = inject(StorefrontCartStateService);

  protected addresses: StorefrontCustomerAddress[] = [];
  protected shippingType: ShippingType = 'ENVIO';
  protected selectedAddressId: number | null = null;
  protected contactPhone = '';
  protected manualAddress = '';
  protected reference = '';
  protected notes = '';
  protected simulating = false;
  protected submitting = false;
  protected simulation: CheckoutSimulation | null = null;
  protected errorMessage: string | null = null;

  protected get items() {
    return this.cartState.cart()?.items ?? [];
  }

  protected get subtotal(): number {
    return parseMoney(this.cartState.cart()?.totals.subtotal);
  }

  async ngOnInit(): Promise<void> {
    if (!this.session.isAuthenticated()) {
      return;
    }

    const initialForm = this.checkoutFacade.createInitialForm(this.session.profile());
    this.shippingType = initialForm.shippingType;
    this.selectedAddressId = initialForm.selectedAddressId;
    this.contactPhone = initialForm.contactPhone;
    this.manualAddress = initialForm.manualAddress;
    this.reference = initialForm.reference;
    this.notes = initialForm.notes;

    try {
      this.addresses = await this.checkoutFlowFacade.loadAddresses();
      this.selectedAddressId = this.checkoutFacade.syncSelectedAddressId(
        this.selectedAddressId,
        this.addresses
      );
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudieron cargar las direcciones.');
    }
  }

  protected onFormChanged(): void {
    this.simulation = null;
    this.errorMessage = null;
  }

  protected shippingTypeLabel(): string {
    return formatShippingType(this.shippingType);
  }

  protected priceValue(value: string | null): number {
    return parseMoney(value);
  }

  protected displayedSubtotal(): number {
    return this.checkoutFlowFacade.displayedSubtotal(this.subtotal, this.simulation);
  }

  protected simulationShippingCost(): number {
    return this.checkoutFlowFacade.simulationShippingCost(this.simulation);
  }

  protected simulationTotal(): number {
    return this.checkoutFlowFacade.simulationTotal(this.simulation);
  }

  protected canSimulate(): boolean {
    return this.checkoutFacade.canSimulate(this.checkoutContext());
  }

  protected simulationReadinessMessage(): string | null {
    return this.checkoutFacade.simulationReadinessMessage(this.checkoutContext());
  }

  /**
   * Ejecuta la simulacion solo una vez por intento visible y corta reentradas si ya hay una
   * solicitud en curso o el usuario paso inmediatamente a confirmar la orden.
   */
  protected async simulate(): Promise<void> {
    if (this.simulating || this.submitting) {
      return;
    }

    this.simulating = true;
    this.errorMessage = null;

    try {
      this.simulation = await this.checkoutFlowFacade.simulate(this.checkoutContext());
    } catch (error) {
      this.simulation = null;
      this.errorMessage = resolveApiErrorMessage(error, this.resolveLocalCheckoutMessage(error));
    } finally {
      this.simulating = false;
    }
  }

  /**
   * Confirma la orden web con un guard clause de reentrada para blindar el flujo frente a dobles
   * clics o eventos repetidos antes de que el boton alcance a repintarse como deshabilitado.
   */
  protected async submit(): Promise<void> {
    if (this.submitting || this.simulating) {
      return;
    }

    const payload = this.checkoutFacade.buildCheckoutPayload(this.checkoutContext());
    if (!payload.ok) {
      this.errorMessage = payload.message;
      return;
    }

    if (!this.simulation) {
      this.errorMessage = 'Simula el checkout antes de confirmar la orden.';
      return;
    }

    this.submitting = true;
    this.errorMessage = null;

    try {
      const submission = await this.checkoutFlowFacade.submit(
        this.checkoutContext(),
        this.simulation.simulationId,
      );
      if (!submission.ok) {
        this.errorMessage = submission.message;
        return;
      }

      await this.cartState.load();
      await this.router.navigate(['/ordenes', submission.order.publicCode]);
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo crear la orden web.');
    } finally {
      this.submitting = false;
    }
  }

  /**
   * Crea una foto coherente del formulario visible para que la fachada de checkout pueda resolver
   * reglas de negocio sin acoplarse a propiedades mutables individuales del componente.
   */
  private checkoutContext(): StorefrontCheckoutContext {
    return this.checkoutFlowFacade.buildContext({
      form: {
        shippingType: this.shippingType,
        selectedAddressId: this.selectedAddressId,
        contactPhone: this.contactPhone,
        manualAddress: this.manualAddress,
        reference: this.reference,
        notes: this.notes,
      },
      items: this.items,
      profile: this.session.profile(),
      addresses: this.addresses,
    });
  }

  private resolveLocalCheckoutMessage(error: unknown): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }

    return 'No se pudo simular el checkout.';
  }
}
