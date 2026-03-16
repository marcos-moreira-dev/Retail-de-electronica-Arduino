import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, Input, ViewChild, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { resolveApiErrorMessage } from '../../core/api/storefront-api.utils';
import { GoogleIdentityService } from '../../core/auth/google-identity.service';
import { sanitizeStorefrontReturnUrl } from '../../core/auth/storefront-auth.utils';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';

@Component({
  selector: 'app-google-login-button',
  imports: [CommonModule],
  template: `
    <div class="sf-google-login">
      <div #buttonHost></div>
      <small class="sf-google-login__message" *ngIf="message">{{ message }}</small>
    </div>
  `,
  styles: `
    .sf-google-login {
      display: grid;
      gap: 10px;
      width: 100%;
    }

    .sf-google-login__message {
      color: var(--sf-text-muted);
      line-height: 1.6;
    }
  `
})
export class GoogleLoginButtonComponent implements AfterViewInit {
  @Input() size: 'large' | 'medium' | 'small' = 'large';
  @Input() redirectToReturnUrl = true;
  @ViewChild('buttonHost', { static: true }) private readonly buttonHost?: ElementRef<HTMLElement>;

  private readonly googleIdentity = inject(GoogleIdentityService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(StorefrontSessionService);

  protected message = '';

  async ngAfterViewInit(): Promise<void> {
    if (!this.buttonHost?.nativeElement) {
      return;
    }

    if (!this.session.googleLoginConfigured()) {
      this.message = 'El acceso con Google no esta disponible en este momento. Intenta nuevamente mas tarde.';
      return;
    }

    try {
      await this.googleIdentity.renderButton(
        this.buttonHost.nativeElement,
        (credential) => {
          void this.handleCredential(credential);
        },
        { size: this.size }
      );
    } catch (error) {
      this.message = resolveApiErrorMessage(error, 'No pudimos habilitar el acceso con Google.');
    }
  }

  private async handleCredential(idToken: string): Promise<void> {
    this.message = '';

    try {
      await this.session.loginWithGoogle(idToken);
      await this.navigateAfterLogin();
    } catch (error) {
      this.message = resolveApiErrorMessage(
        error,
        'No pudimos iniciar sesion en tu cuenta. Intentalo de nuevo en un momento.',
      );
    }
  }

  private async navigateAfterLogin(): Promise<void> {
    if (!this.redirectToReturnUrl) {
      return;
    }

    const returnUrl = sanitizeStorefrontReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
    if (!returnUrl) {
      return;
    }

    await this.router.navigateByUrl(returnUrl);
  }
}
