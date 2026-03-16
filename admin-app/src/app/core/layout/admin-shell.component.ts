import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AdminSessionService } from '../auth/admin-session.service';
import { AdminIconComponent } from '../../shared/ui/admin-icon.component';
import {
  ADMIN_NAVIGATION,
  buildAdminSearchIndex,
  matchAdminSearchEntries
} from './admin-navigation.config';

@Component({
  selector: 'app-admin-shell',
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive, RouterOutlet, AdminIconComponent],
  template: `
    <div class="admin-shell">
      <aside class="admin-side">
        <a class="admin-brand" routerLink="/dashboard">
          <span class="admin-brand__mark">AE</span>
          <span>
            <strong>ElectroMakers GYE</strong>
            <small>Operacion administrativa</small>
          </span>
        </a>

        <div class="admin-nav-group" *ngFor="let group of navGroups()">
          <strong>{{ group.title }}</strong>
          <nav>
            <a *ngFor="let item of group.items" [routerLink]="item.href" routerLinkActive="is-active">
              <app-admin-icon [name]="item.icon" [label]="item.label" tone="muted" />
              <span>{{ item.label }}</span>
            </a>
          </nav>
        </div>
      </aside>

      <div class="admin-main">
        <header class="admin-topbar">
          <form class="admin-topbar__search-wrap" (ngSubmit)="submitSearch()">
            <app-admin-icon name="search" label="Buscar" tone="muted" />
            <input
              class="admin-topbar__search"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              (keydown.escape)="clearSearch()"
              name="globalSearch"
              placeholder="Buscar modulo, reporte o tarea..."
              autocomplete="off"
            />

            <div class="admin-topbar__search-results" *ngIf="searchQuery().trim().length >= 2">
              <button
                class="admin-topbar__search-result"
                type="button"
                *ngFor="let item of searchResults()"
                (click)="openSearchResult(item.href)"
              >
                <app-admin-icon [name]="item.icon" [label]="item.label" tone="muted" />
                <span>
                  <strong>{{ item.label }}</strong>
                  <small>{{ item.description }}</small>
                </span>
              </button>

              <div class="admin-topbar__search-empty" *ngIf="searchResults().length === 0">
                No hay coincidencias para esta busqueda.
              </div>
            </div>
          </form>
          <div class="admin-topbar__meta">
            <span class="admin-badge admin-badge--icon">
              <app-admin-icon name="shield-check" label="Operacion local" />
              <span>Operacion local</span>
            </span>
            <span class="admin-user">{{ session.displayName() }} | {{ session.roleName() }}</span>
            <button class="admin-button admin-button--secondary admin-button--icon" type="button" (click)="logout()">
              <app-admin-icon name="logout-2" label="Salir" />
              <span>Salir</span>
            </button>
          </div>
        </header>

        <router-outlet />
      </div>
    </div>
  `,
  styles: `
    .admin-shell {
      display: grid;
      grid-template-columns: 280px 1fr;
      min-height: 100vh;
    }

    .admin-side {
      position: sticky;
      top: 0;
      height: 100vh;
      padding: 22px;
      border-right: 1px solid var(--admin-border);
      background: #f0f5f8;
      overflow-y: auto;
    }

    .admin-brand {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 28px;
    }

    .admin-brand__mark {
      display: grid;
      place-items: center;
      width: 42px;
      height: 42px;
      border-radius: 14px;
      background: linear-gradient(135deg, var(--admin-brand) 0%, var(--admin-accent) 100%);
      color: white;
      font-family: var(--font-display);
      font-weight: 700;
    }

    .admin-brand strong {
      display: block;
    }

    .admin-brand small {
      color: var(--admin-text-muted);
    }

    .admin-nav-group {
      display: grid;
      gap: 10px;
      margin-bottom: 22px;
    }

    .admin-nav-group strong {
      color: var(--admin-text-muted);
      font-size: 0.8rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .admin-nav-group nav {
      display: grid;
      gap: 6px;
    }

    .admin-nav-group a {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 11px 12px;
      border-radius: 12px;
      color: var(--admin-text-muted);
      font-weight: 700;
    }

    .admin-nav-group a.is-active,
    .admin-nav-group a:hover {
      background: rgba(15, 118, 110, 0.12);
      color: var(--admin-brand);
    }

    .admin-main {
      min-width: 0;
    }

    .admin-topbar {
      position: sticky;
      top: 0;
      z-index: 12;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      min-height: 80px;
      padding: 0 28px;
      border-bottom: 1px solid var(--admin-border);
      background: rgba(245, 247, 251, 0.88);
      backdrop-filter: blur(18px);
    }

    .admin-topbar__search-wrap {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      position: relative;
      width: min(420px, 100%);
      padding: 0 15px;
      border: 1px solid var(--admin-border);
      border-radius: 12px;
      background: white;
    }

    .admin-topbar__search {
      width: 100%;
      padding: 13px 0;
      border: 0;
      background: transparent;
    }

     .admin-topbar__search-results {
      position: absolute;
      left: 0;
      right: 0;
      top: calc(100% + 8px);
      display: grid;
      gap: 6px;
      padding: 10px;
      border: 1px solid var(--admin-border);
      border-radius: 14px;
      background: white;
      box-shadow: var(--shadow-card);
    }

    .admin-topbar__search-result {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      width: 100%;
      padding: 11px 12px;
      border: 0;
      border-radius: 12px;
      background: transparent;
      text-align: left;
    }

    .admin-topbar__search-result:hover {
      background: rgba(15, 118, 110, 0.08);
    }

    .admin-topbar__search-result span {
      display: grid;
      gap: 4px;
    }

    .admin-topbar__search-result small,
    .admin-topbar__search-empty {
      color: var(--admin-text-muted);
      line-height: 1.4;
    }

    .admin-topbar__search-empty {
      padding: 8px 10px;
    }

    .admin-topbar__meta {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .admin-badge--icon,
    .admin-button--icon {
      gap: 8px;
    }

    .admin-user {
      color: var(--admin-text-muted);
      font-weight: 700;
    }

    @media (max-width: 1080px) {
      .admin-shell {
        grid-template-columns: 1fr;
      }

      .admin-side {
        position: static;
        height: auto;
        border-right: 0;
        border-bottom: 1px solid var(--admin-border);
      }
    }
  `
})
/**
 * Renderiza la shell administrativa con un menu lateral estable para que los enlaces activos no
 * regeneren estructuras en cada chequeo y no propaguen ruido de deteccion al resto de la app.
 */
export class AdminShellComponent {
  protected readonly session = inject(AdminSessionService);
  private readonly router = inject(Router);
  protected readonly searchQuery = signal('');

  /**
   * Deriva solo cuando cambia la sesion las secciones visibles del menu y conserva referencias
   * cacheadas entre renders para no reactivar `routerLinkActive` de forma innecesaria.
   */
  protected readonly navGroups = computed(() =>
    ADMIN_NAVIGATION
      .map((group) => ({
        title: group.title,
        items: group.items.filter((item) => this.session.hasAnyRole(item.roles))
      }))
      .filter((group) => group.items.length > 0)
  );

  /**
   * Construye un indice buscable de modulos disponibles segun el rol actual para que el buscador
   * superior pueda navegar modulos reales y no solo actuar como un placeholder visual.
   */
  protected readonly searchResults = computed(() =>
    matchAdminSearchEntries(buildAdminSearchIndex(this.navGroups()), this.searchQuery())
  );

  /**
   * Ejecuta la busqueda global abriendo la mejor coincidencia visible para el rol actual cuando el
   * usuario confirma con Enter y evita dejar el campo en un estado ambiguo tras navegar.
   */
  protected submitSearch(): void {
    const firstResult = this.searchResults()[0];
    if (!firstResult) {
      return;
    }

    this.openSearchResult(firstResult.href);
  }

  /**
   * Navega al modulo seleccionado desde la busqueda y limpia la consulta para que el dropdown no
   * permanezca abierto despues de cambiar de contexto dentro del backoffice.
   */
  protected openSearchResult(href: string): void {
    this.clearSearch();
    void this.router.navigateByUrl(href);
  }

  protected clearSearch(): void {
    this.searchQuery.set('');
  }

  /**
   * Cierra la sesion administrativa y devuelve la navegacion al flujo de autenticacion.
   */
  protected async logout(): Promise<void> {
    this.clearSearch();
    await this.session.logoutEverywhere();
    void this.router.navigate(['/login']);
  }
}
