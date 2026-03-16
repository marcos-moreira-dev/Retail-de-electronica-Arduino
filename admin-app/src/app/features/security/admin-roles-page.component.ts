import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminRole, AdminRoleName } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminNavItem, listAdminModulesByRole } from '../../core/layout/admin-navigation.config';

@Component({
  selector: 'app-admin-roles-page',
  imports: [CommonModule, DatePipe],
  styles: `
    .admin-role-grid {
      display: grid;
      gap: 18px;
    }

    .admin-role-chip-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 12px;
    }

    .admin-role-chip {
      display: inline-flex;
      align-items: center;
      min-height: 36px;
      padding: 0 12px;
      border-radius: 999px;
      background: rgba(15, 118, 110, 0.08);
      color: var(--admin-brand);
      font-weight: 700;
    }
  `,
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap: 24px;">
        <div>
          <h1 class="admin-title">Roles</h1>
          <p class="admin-copy">
            Vista operativa de los roles administrativos y los modulos visibles del sistema.
          </p>
        </div>

        <article class="admin-panel">
          <h2 style="margin:0 0 10px;font-family:var(--font-display);">Criterio de permisos</h2>
          <p class="admin-copy" style="margin:0;">
            Esta matriz resume los modulos visibles y el alcance operativo de cada rol dentro del sistema.
          </p>
        </article>

        <div *ngIf="errorMessage" class="admin-panel" style="border-color: rgba(220, 38, 38, 0.22); color: var(--admin-danger);">
          {{ errorMessage }}
        </div>

        <div class="admin-role-grid" *ngIf="roles.length > 0; else emptyState">
          <article class="admin-panel" *ngFor="let role of roles">
            <div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap;">
              <div>
                <h2 style="margin:0 0 10px;font-family:var(--font-display);">{{ role.name }}</h2>
                <p class="admin-copy" style="margin:0;">{{ roleSummary(role.name) }}</p>
              </div>
              <div style="text-align:right;">
                <span class="admin-badge">{{ surfaceCount(role.name) }} modulos</span>
                <p class="admin-copy" style="margin:10px 0 0;">Creado {{ role.createdAt | date: 'short' }}</p>
              </div>
            </div>

            <div class="admin-grid admin-grid-2" style="margin-top:18px;">
              <article class="admin-panel" style="background: var(--admin-surface-alt);" *ngFor="let group of roleModules(role.name)">
                <strong>{{ group.title }}</strong>
                <div class="admin-role-chip-row">
                  <span class="admin-role-chip" *ngFor="let item of group.items">{{ item.label }}</span>
                </div>
              </article>
            </div>
          </article>
        </div>

        <ng-template #emptyState>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">
              {{ loading ? 'Cargando roles...' : 'No hay roles para mostrar.' }}
            </h2>
            <p class="admin-copy">Todavia no hay roles disponibles para mostrar. Intenta recargar la vista.</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Expone una matriz legible de roles contra modulos visibles del backoffice para que seguridad,
 * soporte y producto compartan la misma lectura funcional del alcance de cada rol administrativo.
 */
export class AdminRolesPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected roles: AdminRole[] = [];
  protected loading = true;
  protected errorMessage: string | null = null;

  /**
   * Sincroniza el catalogo real de roles con el backend antes de construir la matriz de permisos,
   * evitando que el frontend documente nombres o ids que ya no existen en la fuente de verdad.
   */
  async ngOnInit(): Promise<void> {
    await this.loadRoles();
  }

  /**
   * Traduce cada rol a una lectura ejecutiva de negocio para que la pantalla explique no solo el
   * nombre tecnico del rol sino tambien su foco operativo dentro del backoffice.
   */
  protected roleSummary(role: AdminRoleName): string {
    switch (role) {
      case 'ADMIN':
        return 'Gobierna configuracion, seguridad, auditoria, reportes y operacion completa.';
      case 'VENDEDOR':
        return 'Opera pedidos, ventas, clientes y seguimiento comercial sin tocar seguridad del sistema.';
      case 'BODEGA':
        return 'Gestiona inventario, compras, proveedores y stock sin acceder a flujos comerciales sensibles.';
      default:
        return 'Rol administrativo sin descripcion operativa registrada.';
    }
  }

  /**
   * Reutiliza la misma configuracion de navegacion que usa el shell para no mantener una matriz de
   * permisos paralela que se desalinearia facilmente con la UI real del sistema.
   */
  protected roleModules(role: AdminRoleName): Array<{ title: string; items: AdminNavItem[] }> {
    return listAdminModulesByRole(role);
  }

  protected surfaceCount(role: AdminRoleName): number {
    return this.roleModules(role).reduce((total, group) => total + group.items.length, 0);
  }

  /**
   * Lee roles desde el backend y conserva el estado de carga de forma explicita para que la pagina
   * de seguridad distinga entre ausencia real de roles y fallas de conectividad o autorizacion.
   */
  private async loadRoles(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      this.roles = await firstValueFrom(this.api.listRoles({ sort: 'name', order: 'asc' }));
    } catch (error) {
      this.roles = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudieron cargar los roles.');
    } finally {
      this.loading = false;
    }
  }
}
