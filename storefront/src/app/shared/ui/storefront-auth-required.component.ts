import { CommonModule } from '@angular/common';
import { Component, Input, inject } from '@angular/core';

import { StorefrontSessionService } from '../../core/auth/storefront-session.service';
import { GoogleLoginButtonComponent } from './google-login-button.component';

@Component({
  selector: 'app-storefront-auth-required',
  imports: [CommonModule, GoogleLoginButtonComponent],
  template: `
    <article class="sf-card sf-state-card">
      <span class="sf-eyebrow">Acceso a cuenta</span>
      <h1 class="sf-state-card__title">{{ title }}</h1>
      <p class="sf-state-card__copy">{{ description }}</p>
      <app-google-login-button *ngIf="session.googleLoginConfigured()"></app-google-login-button>
      <div class="sf-alert sf-alert--info" *ngIf="!session.googleLoginConfigured()">
        El acceso con Google no esta disponible en este momento. Intenta nuevamente mas tarde.
      </div>
    </article>
  `
})
export class StorefrontAuthRequiredComponent {
  @Input() title = 'Necesitas iniciar sesión';
  @Input() description =
    'Este flujo requiere una cuenta activa del comprador para conservar datos y continuar con la compra.';

  protected readonly session = inject(StorefrontSessionService);
}
