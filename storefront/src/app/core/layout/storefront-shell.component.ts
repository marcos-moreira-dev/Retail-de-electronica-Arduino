import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { StorefrontCartStateService } from '../cart/storefront-cart.state.service';
import { GoogleIdentityService } from '../auth/google-identity.service';
import { StorefrontSessionService } from '../auth/storefront-session.service';
import { StorefrontIconComponent } from '../../shared/ui/storefront-icon.component';

@Component({
  selector: 'app-storefront-shell',
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, StorefrontIconComponent],
  template: `
    <header class="sf-header">
      <div class="sf-container sf-header__inner">
        <a class="sf-brand" routerLink="/">
          <span class="sf-brand__mark" aria-hidden="true">EM</span>
          <span class="sf-brand__copy">
            <img
              class="sf-brand__logo"
              src="/images/branding/logo-horizontal.png"
              alt="ElectroMakers GYE"
            />
            <small>Catálogo, carrito y órdenes web</small>
          </span>
        </a>

        <button
          class="sf-menu-toggle"
          type="button"
          (click)="toggleMobileMenu()"
          [attr.aria-expanded]="mobileMenuOpen"
          aria-controls="storefront-primary-nav"
          [attr.aria-label]="mobileMenuOpen ? 'Cerrar menu principal' : 'Abrir menu principal'"
        >
          <app-storefront-icon name="stack-2" label="Menú" tone="muted" />
          <span>Menú</span>
        </button>

        <nav
          class="sf-nav"
          id="storefront-primary-nav"
          aria-label="Navegación principal"
          [class.is-open]="mobileMenuOpen"
        >
          <a routerLink="/" routerLinkActive="is-active" [routerLinkActiveOptions]="{ exact: true }" (click)="closeMobileMenu()">
            <app-storefront-icon name="home" label="Inicio" tone="muted" />
            <span>Inicio</span>
          </a>
          <a routerLink="/catalogo" routerLinkActive="is-active" (click)="closeMobileMenu()">
            <app-storefront-icon name="category-2" label="Catálogo" tone="muted" />
            <span>Catálogo</span>
          </a>
          <a routerLink="/carrito" routerLinkActive="is-active" (click)="closeMobileMenu()">
            <app-storefront-icon name="shopping-cart" label="Carrito" tone="muted" />
            <span>Carrito</span>
          </a>
          <a routerLink="/cuenta" routerLinkActive="is-active" (click)="closeMobileMenu()">
            <app-storefront-icon name="user-circle" label="Mi cuenta" tone="muted" />
            <span>Mi cuenta</span>
          </a>
        </nav>

        <div class="sf-header__meta">
          <ng-container *ngIf="session.isAuthenticated(); else loggedOut">
            <span class="sf-badge">{{ session.customerName() }}</span>
            <a class="sf-button sf-button--secondary sf-button--icon" routerLink="/carrito">
              <app-storefront-icon name="shopping-cart" label="Carrito" />
              <span>{{ cartState.totalItems() }} productos</span>
            </a>
            <button class="sf-button sf-button--secondary sf-button--icon" type="button" (click)="logout()">
              <app-storefront-icon name="logout-2" label="Salir" />
              <span>Salir</span>
            </button>
          </ng-container>

          <ng-template #loggedOut>
            <span class="sf-badge" *ngIf="session.loading()">Iniciando sesión...</span>
            <a class="sf-button sf-button--secondary sf-button--icon" routerLink="/cuenta" *ngIf="!session.loading()">
              <app-storefront-icon name="brand-google" label="Iniciar sesión" />
              <span>Iniciar sesión</span>
            </a>
          </ng-template>
        </div>
      </div>
    </header>

    <router-outlet />
  `,
  styles: `
    .sf-header {
      position: sticky;
      top: 0;
      z-index: 20;
      background: rgba(247, 250, 252, 0.88);
      backdrop-filter: blur(18px);
      border-bottom: 1px solid var(--sf-border);
    }

    .sf-header__inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      min-height: 76px;
    }

    .sf-brand {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .sf-brand__copy {
      display: grid;
      gap: 5px;
      min-width: 0;
    }

    .sf-brand__mark {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 16px;
      background: linear-gradient(135deg, var(--sf-brand) 0%, var(--sf-accent) 100%);
      color: white;
      font-family: var(--font-display);
      font-weight: 700;
      box-shadow: 0 10px 18px rgba(15, 118, 110, 0.18);
    }

    .sf-brand__logo {
      display: block;
      height: 28px;
      width: auto;
      max-width: min(240px, 42vw);
    }

    .sf-brand small {
      color: var(--sf-text-muted);
      line-height: 1.25;
    }

    .sf-nav {
      display: flex;
      gap: 10px;
      align-items: center;
    }

    .sf-nav a {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      padding: 10px 12px;
      border-radius: 999px;
      color: var(--sf-text-muted);
      font-weight: 700;
      transition: background-color 0.18s ease, color 0.18s ease;
      white-space: nowrap;
    }

    .sf-nav a.is-active,
    .sf-nav a:hover {
      background: rgba(15, 118, 110, 0.08);
      color: var(--sf-text);
    }

    .sf-menu-toggle {
      display: none;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      padding: 0 14px;
      border: 1px solid var(--sf-border);
      border-radius: 999px;
      background: var(--sf-surface);
      color: var(--sf-text);
      font-weight: 700;
      box-shadow: 0 6px 18px rgba(11, 19, 32, 0.05);
    }

    .sf-header__meta {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      justify-content: flex-end;
      min-width: 0;
    }

    .sf-button--icon {
      gap: 10px;
    }

    @media (max-width: 880px) {
      .sf-header__inner {
        min-height: unset;
        padding: 16px 0;
        flex-wrap: wrap;
        align-items: center;
      }

       .sf-menu-toggle {
        display: inline-flex;
        margin-left: auto;
      }

      .sf-nav {
        order: 3;
        width: 100%;
        display: none;
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        padding: 16px;
        border: 1px solid var(--sf-border);
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.94);
        box-shadow: var(--shadow-card);
      }

      .sf-nav.is-open {
        display: flex;
      }

      .sf-nav a {
        justify-content: flex-start;
      }

      .sf-header__meta {
        width: 100%;
        justify-content: flex-start;
      }
    }

    @media (max-width: 640px) {
      .sf-brand__mark {
        width: 40px;
        height: 40px;
        border-radius: 14px;
      }

      .sf-brand__logo {
        max-width: min(200px, 52vw);
      }

      .sf-brand small {
        font-size: 0.78rem;
      }
    }
  `
})
export class StorefrontShellComponent {
  protected readonly session = inject(StorefrontSessionService);
  protected readonly cartState = inject(StorefrontCartStateService);
  private readonly googleIdentity = inject(GoogleIdentityService);
  protected mobileMenuOpen = false;

  protected async logout(): Promise<void> {
    this.googleIdentity.disableAutoSelect();
    await this.session.logoutEverywhere();
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen = false;
  }
}
