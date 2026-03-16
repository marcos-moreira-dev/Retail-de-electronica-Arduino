import { CommonModule, CurrencyPipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { StorefrontApiService } from '../../core/api/storefront-api.service';
import {
  StorefrontCustomerAddress,
  StorefrontOrder
} from '../../core/api/storefront-api.models';
import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';
import { StorefrontAddressCardComponent } from '../../shared/ui/storefront-address-card.component';
import { StorefrontAssetPlaceholderComponent } from '../../shared/ui/storefront-asset-placeholder.component';
import { StorefrontAuthRequiredComponent } from '../../shared/ui/storefront-auth-required.component';
import { StorefrontOrderCardComponent } from '../../shared/ui/storefront-order-card.component';
import { StorefrontAccountFacade } from './storefront-account.facade';
import { StorefrontOrdersFacade } from '../orders/storefront-orders.facade';

@Component({
  selector: 'app-account-overview-page',
  imports: [
    CommonModule,
    CurrencyPipe,
    FormsModule,
    RouterLink,
    StorefrontAddressCardComponent,
    StorefrontAuthRequiredComponent,
    StorefrontAssetPlaceholderComponent,
    StorefrontOrderCardComponent
  ],
  template: `
    <section class="sf-section">
      <div class="sf-container" *ngIf="!session.isAuthenticated()">
        <app-storefront-auth-required
          title="Inicia sesión para acceder a tu cuenta"
          description="Desde tu cuenta puedes conservar direcciones, revisar órdenes y retomar el proceso de compra con mayor facilidad."
        />
      </div>

      <div class="sf-container sf-grid sf-grid-2" *ngIf="session.isAuthenticated()">
        <article class="sf-card sf-state-card" *ngIf="loadingProfileData">
          <h2 class="sf-state-card__title">Cargando cuenta...</h2>
          <p class="sf-state-card__copy">Estamos reuniendo tu perfil, direcciones y órdenes recientes.</p>
        </article>

        <ng-container *ngIf="!loadingProfileData">
        <article class="sf-card sf-account-hero">
          <div class="sf-account-hero__header">
            <div>
              <span class="sf-eyebrow">Mi cuenta</span>
              <h1 class="sf-title">{{ profileName }}</h1>
              <p class="sf-copy">
                Revisa tus datos principales, mantén direcciones listas para checkout y consulta el estado de tus órdenes web.
              </p>
            </div>
            <span class="sf-badge">{{ accountProvider }}</span>
          </div>

          <div class="sf-chip-row" style="margin-top: 22px;">
            <span class="sf-chip">{{ accountEmail }}</span>
            <span class="sf-chip">{{ accountPhone }}</span>
            <span class="sf-chip">Cuenta #{{ accountId }}</span>
          </div>

          <div class="sf-account-metrics">
            <article class="sf-account-metric">
              <span class="sf-kicker">Direcciones</span>
              <strong>{{ addresses.length }}</strong>
              <small>{{ defaultAddressLabel }} queda lista para futuros checkouts.</small>
            </article>

            <article class="sf-account-metric">
              <span class="sf-kicker">Órdenes activas</span>
              <strong>{{ activeOrders }}</strong>
              <small>Seguimiento disponible desde el historial web.</small>
            </article>

            <article class="sf-account-metric">
              <span class="sf-kicker">Consumo total</span>
              <strong>{{ totalSpent | currency: 'USD' }}</strong>
              <small>Acumulado referencial de órdenes web del comprador.</small>
            </article>
          </div>
        </article>

        <article class="sf-card">
          <span class="sf-kicker">Perfil de compra</span>
          <div class="sf-grid" style="margin-top: 18px;">
            <label class="sf-field">
              <span>Nombre completo</span>
              <input [(ngModel)]="draftFullName" name="draftFullName" />
            </label>

            <label class="sf-field">
              <span>Teléfono</span>
              <input [(ngModel)]="draftPhone" name="draftPhone" />
            </label>

            <label class="sf-field">
              <span>Dirección base</span>
              <textarea [(ngModel)]="draftAddress" name="draftAddress"></textarea>
            </label>
          </div>

          <div class="sf-alert sf-alert--error" *ngIf="errorMessage">{{ errorMessage }}</div>
          <div class="sf-alert sf-alert--info" *ngIf="successMessage">{{ successMessage }}</div>

          <div class="sf-inline-actions" style="margin-top: 24px;">
            <button class="sf-button sf-button--primary" type="button" [disabled]="saving" (click)="saveProfile()">
              {{ saving ? 'Guardando...' : 'Guardar perfil' }}
            </button>
            <a class="sf-button sf-button--secondary" routerLink="/cuenta/direcciones">Administrar direcciones</a>
            <a class="sf-button sf-button--secondary" routerLink="/ordenes">Ver historial</a>
          </div>
        </article>
        </ng-container>
      </div>
    </section>

    <section class="sf-section" *ngIf="session.isAuthenticated() && !loadingProfileData">
      <div class="sf-container sf-grid sf-grid-2">
        <article class="sf-card">
          <div class="sf-toolbar" style="margin-bottom: 18px;">
            <div>
              <div class="sf-eyebrow">Direcciones guardadas</div>
              <h2 class="sf-title" style="font-size: clamp(1.5rem, 3vw, 2.2rem);">Direcciones listas para despachar</h2>
            </div>
            <a class="sf-button sf-button--secondary" routerLink="/cuenta/direcciones">Editar</a>
          </div>

          <div class="sf-account-list" *ngIf="addresses.length > 0; else noAddresses">
            <app-storefront-address-card
              *ngFor="let address of addresses"
              [address]="address"
              [editable]="false"
              [removable]="false"
              [preferAction]="false"
            />
          </div>

          <ng-template #noAddresses>
            <article class="sf-card sf-state-card">
              <app-storefront-asset-placeholder
                title="Cuenta sin direcciones"
                path="storefront/public/images/empty-states/address-empty.svg"
                size="landscape"
                fit="contain"
              />
                <h3 class="sf-state-card__title" style="font-size: 1.3rem;">No hay direcciones guardadas</h3>
                <p class="sf-state-card__copy">
                  Crea al menos una dirección para reutilizarla en el checkout.
                </p>
            </article>
          </ng-template>
        </article>

        <article class="sf-card">
          <div class="sf-toolbar" style="margin-bottom: 18px;">
            <div>
              <div class="sf-eyebrow">Órdenes recientes</div>
              <h2 class="sf-title" style="font-size: clamp(1.5rem, 3vw, 2.2rem);">Seguimiento y recompra</h2>
            </div>
            <a class="sf-button sf-button--secondary" routerLink="/ordenes">Abrir historial</a>
          </div>

          <div class="sf-account-list" *ngIf="recentOrders.length > 0; else noOrders">
            <app-storefront-order-card *ngFor="let order of recentOrders" [order]="order" />
          </div>

          <ng-template #noOrders>
            <article class="sf-card sf-state-card">
              <app-storefront-asset-placeholder
                title="Cuenta sin ordenes"
                path="storefront/public/images/empty-states/orders-empty.svg"
                size="landscape"
                fit="contain"
              />
                <h3 class="sf-state-card__title" style="font-size: 1.3rem;">Todavía no hay órdenes web</h3>
                <p class="sf-state-card__copy">
                  Cuando completes una orden web, el historial aparecerá aquí.
                </p>
            </article>
          </ng-template>
        </article>
      </div>
    </section>
  `,
  styles: `
    .sf-account-hero {
      background:
        linear-gradient(135deg, rgba(20, 184, 166, 0.12) 0%, rgba(255, 255, 255, 0.96) 55%),
        var(--sf-surface);
    }

    .sf-account-hero__header {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      align-items: flex-start;
    }

    .sf-account-metrics {
      display: grid;
      gap: 16px;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      margin-top: 24px;
    }

    .sf-account-metric {
      padding: 18px;
      border: 1px solid rgba(15, 118, 110, 0.14);
      border-radius: 18px;
      background: rgba(255, 255, 255, 0.86);
    }

    .sf-account-metric strong {
      display: block;
      margin: 6px 0 8px;
      font-family: var(--font-display);
      font-size: 1.8rem;
      line-height: 1;
    }

    .sf-account-metric small {
      color: var(--sf-text-muted);
      line-height: 1.6;
    }

    .sf-account-list {
      display: grid;
      gap: 16px;
    }

    .sf-account-list__item {
      padding: 18px;
      border: 1px solid var(--sf-border);
      border-radius: 18px;
      background: var(--sf-surface-alt);
    }

  `
})
/**
 * Consolida el perfil del comprador, sus direcciones y sus ordenes recientes asegurando que los
 * borradores del formulario se sincronicen con la sesion refrescada antes de mostrarse en pantalla.
 */
export class AccountOverviewPageComponent implements OnInit {
  private readonly api = inject(StorefrontApiService);
  private readonly accountFacade = inject(StorefrontAccountFacade);
  private readonly ordersFacade = inject(StorefrontOrdersFacade);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly session = inject(StorefrontSessionService);

  protected addresses: StorefrontCustomerAddress[] = [];
  protected recentOrders: StorefrontOrder[] = [];
  protected draftFullName = '';
  protected draftPhone = '';
  protected draftAddress = '';
  protected saving = false;
  protected loadingProfileData = false;
  protected errorMessage: string | null = null;
  protected successMessage: string | null = null;

  protected get profileName(): string {
    return this.accountFacade.profileName(this.session.profile());
  }

  protected get accountProvider(): string {
    return this.accountFacade.accountProvider(this.session.profile());
  }

  protected get accountEmail(): string {
    return this.accountFacade.accountEmail(this.session.profile());
  }

  protected get accountPhone(): string {
    return this.accountFacade.accountPhone(this.session.profile());
  }

  protected get accountId(): number {
    return this.accountFacade.accountId(this.session.profile());
  }

  protected get activeOrders(): number {
    return this.ordersFacade.activeOrdersCount(this.recentOrders);
  }

  protected get totalSpent(): number {
    return this.ordersFacade.totalSpent(this.recentOrders);
  }

  protected get defaultAddressLabel(): string {
    return this.accountFacade.defaultAddressLabel(this.addresses);
  }

  /**
   * Refresca la sesion del comprador antes de cargar datos complementarios para que el formulario
   * de perfil no quede con campos vacios cuando la sesion termina de hidratarse despues del login.
   */
  async ngOnInit(): Promise<void> {
    if (!this.session.isAuthenticated()) {
      return;
    }

    this.loadingProfileData = true;

    try {
      await this.session.refreshProfile();
      this.patchDraftFromProfile();

      const [addresses, orders] = await Promise.all([
        firstValueFrom(this.api.listAddresses()),
        firstValueFrom(this.api.listOrders({ page: 1, size: 6 }))
      ]);

      this.addresses = addresses;
      this.recentOrders = orders.items;
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudieron cargar los datos de la cuenta.');
    } finally {
      this.loadingProfileData = false;
      this.cdr.detectChanges();
    }
  }

  /**
   * Actualiza el perfil del comprador con una barrera de reentrada para impedir envios repetidos
   * cuando el usuario pulsa guardar varias veces antes del repintado del boton.
   */
  protected async saveProfile(): Promise<void> {
    if (this.saving) {
      return;
    }

    this.saving = true;
    this.errorMessage = null;
    this.successMessage = null;

    try {
      await this.session.updateProfile(
        this.accountFacade.buildProfilePayload({
          fullName: this.draftFullName,
          phone: this.draftPhone,
          address: this.draftAddress
        })
      );

      this.patchDraftFromProfile();
      this.successMessage = 'Perfil actualizado.';
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo actualizar el perfil.');
    } finally {
      this.saving = false;
    }
  }

  protected totalValue(order: StorefrontOrder): number {
    return this.ordersFacade.totalValue(order);
  }

  protected orderStatusLabel(order: StorefrontOrder): string {
    return this.ordersFacade.orderStatusLabel(order);
  }

  /**
   * Replica en los controles editables los datos vigentes de la sesion para que el comprador vea
   * el mismo estado tanto en la cabecera de cuenta como en el formulario de actualizacion.
   */
  private patchDraftFromProfile(): void {
    const draft = this.accountFacade.createProfileDraft(this.session.profile());
    this.draftFullName = draft.fullName;
    this.draftPhone = draft.phone;
    this.draftAddress = draft.address;
  }
}
