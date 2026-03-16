import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { StorefrontApiService } from '../../core/api/storefront-api.service';
import { StorefrontCustomerAddress } from '../../core/api/storefront-api.models';
import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';
import { StorefrontAddressCardComponent } from '../../shared/ui/storefront-address-card.component';
import { StorefrontAssetPlaceholderComponent } from '../../shared/ui/storefront-asset-placeholder.component';
import { StorefrontAuthRequiredComponent } from '../../shared/ui/storefront-auth-required.component';
import { StorefrontAccountFacade, StorefrontAddressDraft } from './storefront-account.facade';

@Component({
  selector: 'app-account-addresses-page',
  imports: [
    CommonModule,
    FormsModule,
    StorefrontAddressCardComponent,
    StorefrontAuthRequiredComponent,
    StorefrontAssetPlaceholderComponent
  ],
  template: `
    <section class="sf-section">
      <div class="sf-container" *ngIf="!session.isAuthenticated()">
        <app-storefront-auth-required
          title="Inicia sesión para gestionar tus direcciones"
          description="La libreta de direcciones queda asociada a tu cuenta para facilitar futuros checkouts."
        />
      </div>

      <div class="sf-container" *ngIf="session.isAuthenticated()">
        <div class="sf-toolbar">
          <div>
            <div class="sf-eyebrow">Direcciones</div>
            <h1 class="sf-title">Libreta de direcciones del comprador</h1>
          </div>
          <button class="sf-button sf-button--primary" type="button" (click)="startCreate()">
            {{ editingId === null ? 'Nueva dirección' : 'Cancelar edición' }}
          </button>
        </div>

        <article class="sf-card sf-state-card" *ngIf="loadingAddresses">
          <h2 class="sf-state-card__title">Cargando direcciones...</h2>
          <p class="sf-state-card__copy">Estamos consultando tu libreta para preparar el formulario y el listado.</p>
        </article>

        <div class="sf-grid sf-grid-2" *ngIf="!loadingAddresses">
          <article class="sf-card">
            <span class="sf-kicker">{{ editingId === null ? 'Nueva dirección' : 'Editar dirección' }}</span>

            <div class="sf-grid" style="margin-top: 18px;">
              <label class="sf-field">
                <span>Etiqueta</span>
                <input [(ngModel)]="draft.label" name="label" placeholder="Casa, oficina, campus..." />
              </label>

              <label class="sf-field">
                <span>Destinatario</span>
                <input [(ngModel)]="draft.recipientName" name="recipientName" placeholder="Nombre de quien recibe" />
              </label>

              <label class="sf-field">
                <span>Teléfono</span>
                <input [(ngModel)]="draft.phone" name="phone" placeholder="0999999999" />
              </label>

              <label class="sf-field">
                <span>Dirección</span>
                <textarea [(ngModel)]="draft.address" name="address"></textarea>
              </label>

              <label class="sf-field">
                <span>Referencia</span>
                <input [(ngModel)]="draft.reference" name="reference" placeholder="Casa esquinera, oficina, local..." />
              </label>

              <label class="sf-field">
                <span style="display: flex; align-items: center; gap: 10px;">
                  <input type="checkbox" [(ngModel)]="draft.preferred" name="preferred" style="width: auto;" />
                  Marcar como dirección preferida
                </span>
              </label>
            </div>

            <div class="sf-alert sf-alert--error" *ngIf="errorMessage">{{ errorMessage }}</div>
            <div class="sf-alert sf-alert--info" *ngIf="successMessage">{{ successMessage }}</div>

            <div class="sf-inline-actions" style="margin-top: 24px;">
              <button class="sf-button sf-button--primary" type="button" [disabled]="saving" (click)="submit()">
                {{ saving ? 'Guardando...' : editingId === null ? 'Guardar dirección' : 'Actualizar dirección' }}
              </button>
            </div>
          </article>

          <div class="sf-card-list">
            <app-storefront-address-card
              *ngFor="let address of addresses"
              [address]="address"
              (edit)="edit(address)"
              (markPreferred)="setPreferred(address)"
              (remove)="remove(address)"
            />

            <article class="sf-card sf-state-card" *ngIf="addresses.length === 0">
              <app-storefront-asset-placeholder
                title="Sin direcciones guardadas"
                path="storefront/public/images/empty-states/address-empty.svg"
                size="landscape"
                fit="contain"
              />
              <h2 class="sf-state-card__title" style="font-size: 1.5rem;">No hay direcciones guardadas</h2>
              <p class="sf-state-card__copy">
                Crea la primera dirección para reutilizarla en el checkout.
              </p>
            </article>
          </div>
        </div>
      </div>
    </section>
  `
})
/**
 * Gestiona la libreta de direcciones del comprador reutilizando datos ya conocidos del perfil para
 * reducir friccion cuando se crea la primera direccion desde una cuenta recien autenticada.
 */
export class AccountAddressesPageComponent implements OnInit {
  private readonly api = inject(StorefrontApiService);
  private readonly accountFacade = inject(StorefrontAccountFacade);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly session = inject(StorefrontSessionService);

  protected addresses: StorefrontCustomerAddress[] = [];
  protected editingId: number | null = null;
  protected saving = false;
  protected loadingAddresses = false;
  protected errorMessage: string | null = null;
  protected successMessage: string | null = null;
  protected draft: StorefrontAddressDraft = this.createEmptyDraft();

  async ngOnInit(): Promise<void> {
    if (!this.session.isAuthenticated()) {
      return;
    }

    this.loadingAddresses = true;

    try {
      await this.loadAddresses();
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudieron cargar las direcciones.');
    } finally {
      this.loadingAddresses = false;
      this.cdr.detectChanges();
    }
  }

  protected startCreate(): void {
    if (this.editingId !== null) {
      this.editingId = null;
      this.draft = this.createEmptyDraft();
      this.errorMessage = null;
      this.successMessage = null;
      return;
    }

    this.draft = this.createEmptyDraft();
    this.errorMessage = null;
    this.successMessage = null;
  }

  protected edit(address: StorefrontCustomerAddress): void {
    this.editingId = address.id;
    this.draft = this.accountFacade.createAddressDraftFromAddress(address);
    this.errorMessage = null;
    this.successMessage = null;
  }

  protected async setPreferred(address: StorefrontCustomerAddress): Promise<void> {
    this.errorMessage = null;

    try {
      await firstValueFrom(this.api.setPreferredAddress(address.id));
      await this.loadAddresses();
      this.successMessage = 'Dirección preferida actualizada.';
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo actualizar la dirección preferida.');
    }
  }

  protected async remove(address: StorefrontCustomerAddress): Promise<void> {
    this.errorMessage = null;

    try {
      await firstValueFrom(this.api.deleteAddress(address.id));
      await this.loadAddresses();
      this.successMessage = 'Dirección eliminada.';
      if (this.editingId === address.id) {
        this.editingId = null;
        this.draft = this.createEmptyDraft();
      }
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo eliminar la dirección.');
    }
  }

  /**
   * Guarda una direccion solo una vez por intento visible para evitar creaciones duplicadas si el
   * usuario vuelve a pulsar antes de que el boton alcance a deshabilitarse.
   */
  protected async submit(): Promise<void> {
    if (this.saving) {
      return;
    }

    this.saving = true;
    this.errorMessage = null;
    this.successMessage = null;

    try {
      const payload = this.accountFacade.buildAddressPayload(this.draft);
      if (!payload.ok) {
        this.errorMessage = payload.message;
        return;
      }

      if (this.editingId === null) {
        await firstValueFrom(this.api.createAddress(payload.createPayload));
        this.successMessage = 'Dirección creada.';
      } else {
        await firstValueFrom(this.api.updateAddress(this.editingId, payload.updatePayload));
        this.successMessage = 'Dirección actualizada.';
      }

      await this.loadAddresses();
      this.editingId = null;
      this.draft = this.createEmptyDraft();
    } catch (error) {
      this.errorMessage = resolveApiErrorMessage(error, 'No se pudo guardar la dirección.');
    } finally {
      this.saving = false;
    }
  }

  private async loadAddresses(): Promise<void> {
    this.loadingAddresses = true;

    try {
      this.addresses = await firstValueFrom(this.api.listAddresses());
    } finally {
      this.loadingAddresses = false;
      this.cdr.detectChanges();
    }
  }

  /**
   * Genera un borrador inicial con los datos base del comprador para que la primera direccion
   * aproveche nombre, telefono o direccion previa sin obligar a reescribirlos manualmente.
   */
  private createEmptyDraft() {
    return this.accountFacade.createAddressDraftFromProfile(this.session.profile());
  }
}
