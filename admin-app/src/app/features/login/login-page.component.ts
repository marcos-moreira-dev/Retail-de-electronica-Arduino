import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { resolveAdminPostLoginUrl } from '../../core/auth/admin-auth-navigation';
import { AdminSessionService } from '../../core/auth/admin-session.service';
import { AdminAssetPlaceholderComponent } from '../../shared/ui/admin-asset-placeholder.component';
import { AdminIconComponent } from '../../shared/ui/admin-icon.component';

@Component({
  selector: 'app-login-page',
  imports: [CommonModule, ReactiveFormsModule, AdminAssetPlaceholderComponent, AdminIconComponent],
  template: `
    <section class="admin-page" style="display:grid;place-items:center;background:linear-gradient(180deg,#eef4f7 0%, #f5f7fb 100%);">
      <div class="admin-grid admin-grid-2" style="width:min(1040px, 100%);align-items:stretch;">
        <article class="admin-panel" style="padding:34px;">
          <div style="width:min(240px, 100%);">
            <app-admin-asset-placeholder
              title="Logo principal del admin"
              path="admin-app/public/images/branding/logo-admin.svg"
              size="landscape"
              fit="contain"
            />
          </div>

          <span class="admin-badge admin-badge--icon">
            <app-admin-icon name="shield-lock" label="Acceso administrativo" />
          <span>Acceso administrativo</span>
          </span>
          <h1 class="admin-title" style="margin-top:18px;">Ingreso administrativo</h1>
          <p class="admin-copy">
            Usa tu cuenta administrativa para gestionar catalogo, pedidos, ventas y operacion diaria.
          </p>

          <form class="admin-grid" style="margin-top:24px;" [formGroup]="form" (ngSubmit)="submit()">
            <input
              type="text"
              formControlName="username"
              placeholder="usuario"
              autocomplete="username"
              style="padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
            <input
              type="password"
              formControlName="password"
              placeholder="contrasena"
              autocomplete="current-password"
              style="padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />

            <div class="admin-copy" *ngIf="errorMessage" role="alert" style="color:var(--admin-danger);">
              {{ errorMessage }}
            </div>

            <button class="admin-button admin-button--primary" type="submit" [disabled]="form.invalid || submitting">
              {{ submitting ? 'Ingresando...' : 'Entrar al dashboard' }}
            </button>
          </form>
        </article>

        <aside class="admin-panel" style="padding:28px;display:grid;gap:18px;">
          <app-admin-asset-placeholder
            title="Visual lateral de login"
            path="admin-app/public/images/login/login-side-panel.webp"
            size="portrait"
          />

          <div class="admin-grid" style="gap:12px;">
            <div>
              <strong class="admin-badge admin-badge--icon">
                <app-admin-icon name="device-laptop" label="Visual de apoyo" />
                <span>Operacion central</span>
              </strong>
              <p class="admin-copy" style="margin-top:12px;">
                Este panel acompana el acceso administrativo con una visual sobria de operacion,
                control y seguimiento comercial.
              </p>
            </div>

            <p class="admin-copy">
              La composicion visual refuerza una idea simple: operar con claridad, criterio comercial
              y trazabilidad diaria.
            </p>
          </div>
        </aside>
      </div>
    </section>
  `
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(AdminSessionService);

  protected readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(4)]]
  });

  protected submitting = false;
  protected errorMessage: string | null = null;

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = null;

    try {
      await this.session.login(this.form.getRawValue());
      await this.router.navigateByUrl(
        resolveAdminPostLoginUrl(this.route.snapshot.queryParamMap.get('returnUrl'))
      );
    } catch (error) {
      this.errorMessage = resolveAdminApiErrorMessage(
        error,
        'No pudimos iniciar sesion. Revisa tus datos e intentalo otra vez.',
      );
    } finally {
      this.submitting = false;
    }
  }
}
