import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';

import { StorefrontCustomerAddress } from '../../core/api/storefront-api.models';

@Component({
  selector: 'app-storefront-address-card',
  imports: [CommonModule],
  template: `
    <article class="sf-card sf-address-card">
      <div class="sf-address-card__head">
        <strong>{{ address().label || fallbackLabel() }}</strong>
        <span class="sf-badge" *ngIf="address().preferred">Preferida</span>
      </div>

      <p class="sf-copy sf-address-card__copy">
        {{ address().recipientName || 'Sin destinatario registrado' }}<br />
        {{ address().address }}<br />
        {{ address().reference || 'Sin referencia registrada' }}
      </p>

      <div class="sf-inline-actions" *ngIf="editable() || removable() || preferAction()" style="margin-top: 18px;">
        <button class="sf-button sf-button--secondary" type="button" *ngIf="editable()" (click)="edit.emit()">
          Editar
        </button>
        <button
          class="sf-button sf-button--secondary"
          type="button"
          *ngIf="preferAction() && !address().preferred"
          (click)="markPreferred.emit()"
        >
          Marcar preferida
        </button>
        <button class="sf-button sf-button--danger" type="button" *ngIf="removable()" (click)="remove.emit()">
          Eliminar
        </button>
      </div>
    </article>
  `,
  styles: `
    .sf-address-card {
      display: grid;
      gap: 14px;
    }

    .sf-address-card__head {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: center;
      flex-wrap: wrap;
    }

    .sf-address-card__copy {
      margin-top: 0;
    }
  `
})
export class StorefrontAddressCardComponent {
  readonly address = input.required<StorefrontCustomerAddress>();
  readonly fallbackLabel = input('Dirección guardada');
  readonly editable = input(true);
  readonly removable = input(true);
  readonly preferAction = input(true);

  readonly edit = output<void>();
  readonly markPreferred = output<void>();
  readonly remove = output<void>();
}
