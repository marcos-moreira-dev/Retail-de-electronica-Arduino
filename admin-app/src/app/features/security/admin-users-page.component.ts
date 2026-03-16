import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminRole, AdminUser } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminSessionService } from '../../core/auth/admin-session.service';
import { formatAdminBoolean } from '../../shared/utils/admin-format.utils';

type UserFormState = {
  roleId: number | null;
  name: string;
  username: string;
  password: string;
  active: boolean;
};

@Component({
  selector: 'app-admin-users-page',
  imports: [CommonModule, DatePipe, FormsModule],
  styles: `
    .admin-form-grid {
      display: grid;
      gap: 16px;
    }

    .admin-form-grid--2 {
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    }

    .admin-field {
      display: grid;
      gap: 8px;
    }

    .admin-field--full {
      grid-column: 1 / -1;
    }

    .admin-field input,
    .admin-field select {
      width: 100%;
      padding: 13px 15px;
      border: 1px solid var(--admin-border);
      border-radius: 12px;
      background: var(--admin-surface);
    }

    .admin-inline-check {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      font-weight: 600;
    }

    .admin-form-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
  `,
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap: 24px;">
        <div>
          <h1 class="admin-title">Usuarios</h1>
          <p class="admin-copy">
            Gestiona cuentas administrativas, rol operativo y estado de acceso al sistema.
          </p>
        </div>

        <article class="admin-panel" *ngIf="canManageUsers(); else readOnlyUsers">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">
                {{ editingUserId ? 'Editar usuario #' + editingUserId : 'Registrar usuario' }}
              </h2>
              <p class="admin-copy" style="margin:0;">
                Define el acceso, el rol operativo y los datos clave de cada cuenta administrativa.
              </p>
            </div>
            <span class="admin-badge">{{ editingUserId ? 'Guardar cambios' : 'Crear usuario' }}</span>
          </div>

          <form class="admin-form-grid admin-form-grid--2" style="margin-top:18px;" (ngSubmit)="saveUser()">
            <label class="admin-field">
              <span>Rol</span>
              <select [(ngModel)]="userForm.roleId" name="userRoleId">
                <option [ngValue]="null">Selecciona un rol</option>
                <option *ngFor="let role of roles" [ngValue]="role.id">
                  {{ role.name }}
                </option>
              </select>
            </label>

            <label class="admin-field">
              <span>Estado inicial</span>
              <span class="admin-inline-check">
                <input [(ngModel)]="userForm.active" name="userActive" type="checkbox" />
                <span>Cuenta activa para login</span>
              </span>
            </label>

            <label class="admin-field">
              <span>Nombre</span>
              <input [(ngModel)]="userForm.name" name="userName" placeholder="Administrador principal" />
            </label>

            <label class="admin-field">
              <span>Username</span>
              <input [(ngModel)]="userForm.username" name="userUsername" placeholder="admin.operaciones" />
            </label>

            <label class="admin-field admin-field--full">
              <span>{{ editingUserId ? 'Nueva password (opcional)' : 'Password inicial' }}</span>
              <input
                [(ngModel)]="userForm.password"
                name="userPassword"
                type="password"
                placeholder="{{ editingUserId ? 'Deja vacio para conservar la actual' : 'Clave temporal del usuario' }}"
              />
            </label>

            <div class="admin-form-actions admin-field--full">
              <button class="admin-button admin-button--primary" type="submit" [disabled]="formSaving">
                {{ formSaving ? 'Guardando...' : editingUserId ? 'Guardar cambios' : 'Crear usuario' }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetForm()">
                {{ editingUserId ? 'Cancelar edicion' : 'Limpiar formulario' }}
              </button>
            </div>
          </form>
        </article>

        <ng-template #readOnlyUsers>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">Modo consulta</h2>
            <p class="admin-copy" style="margin:0;">
              Solo el rol <code>ADMIN</code> puede administrar usuarios del sistema.
            </p>
          </article>
        </ng-template>

        <form class="admin-panel" (ngSubmit)="applyFilters()" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;">
          <label style="flex:1 1 320px;">
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Buscar</span>
            <input
              [(ngModel)]="searchTerm"
              name="searchTerm"
              placeholder="Nombre, username o rol..."
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            <button class="admin-button admin-button--primary" type="submit" [disabled]="loading">
              Aplicar filtros
            </button>
            <button class="admin-button admin-button--secondary" type="button" (click)="resetFilters()">
              Limpiar filtros
            </button>
          </div>
        </form>

        <div *ngIf="errorMessage" class="admin-alert admin-alert--error" role="alert" aria-live="assertive">
          {{ errorMessage }}
        </div>

        <div *ngIf="actionMessage" class="admin-alert admin-alert--info" role="status" aria-live="polite">
          {{ actionMessage }}
        </div>

        <article class="admin-panel" *ngIf="items.length > 0; else emptyState">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">
            <strong>{{ total }} registros</strong>
            <span class="admin-badge">Pagina {{ page }} de {{ totalPages }}</span>
          </div>

          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Creado</th>
                  <th>Actualizado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of items">
                  <td>
                    <strong>{{ item.name }}</strong>
                    <div class="admin-copy">{{ item.username }} | #{{ item.id }}</div>
                  </td>
                  <td>{{ item.role.name }}</td>
                  <td>{{ booleanLabel(item.active, 'Activo', 'Inactivo') }}</td>
                  <td>{{ item.createdAt | date: 'short' }}</td>
                  <td>{{ item.updatedAt | date: 'short' }}</td>
                  <td>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;" *ngIf="canManageUsers(); else readOnlyActions">
                      <button class="admin-button admin-button--secondary" type="button" (click)="editUser(item)">
                        Editar
                      </button>
                      <button
                        class="admin-button admin-button--secondary"
                        type="button"
                        [disabled]="savingId === item.id"
                        (click)="toggleUserActive(item)"
                      >
                        {{ item.active ? 'Desactivar acceso' : 'Activar acceso' }}
                      </button>
                    </div>
                    <ng-template #readOnlyActions>
                      <span class="admin-copy">Solo lectura</span>
                    </ng-template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:18px;">
            <button class="admin-button admin-button--secondary" type="button" [disabled]="page <= 1 || loading" (click)="goToPage(page - 1)">
              Pagina anterior
            </button>
            <button class="admin-button admin-button--secondary" type="button" [disabled]="page >= totalPages || loading" (click)="goToPage(page + 1)">
              Siguiente pagina
            </button>
          </div>
        </article>

        <ng-template #emptyState>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">
              {{ loading ? 'Cargando usuarios...' : 'No hay usuarios para esos filtros.' }}
            </h2>
            <p class="admin-copy">Ajusta filtros o registra una cuenta administrativa para ver resultados aqui.</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Centraliza la administracion de cuentas del backoffice combinando listado, alta, edicion y
 * activacion para que el rol `ADMIN` gobierne accesos sin salir de la consola operativa.
 */
export class AdminUsersPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly session = inject(AdminSessionService);

  protected items: AdminUser[] = [];
  protected roles: AdminRole[] = [];
  protected userForm: UserFormState = this.createEmptyForm();
  protected editingUserId: number | null = null;
  protected searchTerm = '';
  protected loading = true;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;
  protected savingId: number | null = null;
  protected formSaving = false;
  protected page = 1;
  protected totalPages = 1;
  protected total = 0;

  /**
   * Precarga roles y usuarios en paralelo para que el formulario y la tabla principal queden
   * utilizables desde la primera visita sin depender de round-trips secuenciales innecesarios.
   */
  async ngOnInit(): Promise<void> {
    await Promise.allSettled([this.loadRoles(), this.loadUsers()]);
  }

  protected canManageUsers(): boolean {
    return this.session.hasAnyRole(['ADMIN']);
  }

  protected booleanLabel(value: boolean, positive: string, negative: string): string {
    return formatAdminBoolean(value, positive, negative);
  }

  protected async applyFilters(): Promise<void> {
    this.page = 1;
    await this.loadUsers();
  }

  protected async resetFilters(): Promise<void> {
    this.searchTerm = '';
    this.page = 1;
    await this.loadUsers();
  }

  protected async goToPage(page: number): Promise<void> {
    this.page = page;
    await this.loadUsers();
  }

  /**
   * Carga un usuario del listado dentro del formulario, preservando el password en blanco para que
   * la edicion no fuerce una rotacion de clave cuando solo cambian nombre, rol o estado.
   */
  protected editUser(item: AdminUser): void {
    this.editingUserId = item.id;
    this.userForm = {
      roleId: item.roleId,
      name: item.name,
      username: item.username,
      password: '',
      active: item.active
    };
    this.actionMessage = null;
  }

  protected resetForm(): void {
    this.editingUserId = null;
    this.userForm = this.createEmptyForm();
  }

  /**
   * Valida y persiste altas o ediciones de cuentas administrativas, manteniendo la password como un
   * cambio opcional en modo edicion para no sobrescribir credenciales sin intencion explicita.
   */
  protected async saveUser(): Promise<void> {
    const roleId = this.userForm.roleId;
    const name = this.userForm.name.trim();
    const username = this.userForm.username.trim().toLowerCase();
    const password = this.userForm.password.trim();

    if (!roleId) {
      this.actionMessage = 'Selecciona el rol operativo del usuario.';
      return;
    }

    if (name.length < 2) {
      this.actionMessage = 'El usuario necesita un nombre de al menos 2 caracteres.';
      return;
    }

    if (username.length < 3) {
      this.actionMessage = 'El username necesita al menos 3 caracteres.';
      return;
    }

    if (/\s/.test(username)) {
      this.actionMessage = 'El username no puede contener espacios.';
      return;
    }

    if (!this.editingUserId && password.length < 4) {
      this.actionMessage = 'La password inicial debe tener al menos 4 caracteres.';
      return;
    }

    if (this.editingUserId && password.length > 0 && password.length < 4) {
      this.actionMessage = 'La nueva password debe tener al menos 4 caracteres.';
      return;
    }

    this.formSaving = true;
    this.actionMessage = null;

    try {
      if (this.editingUserId) {
        await firstValueFrom(
          this.api.updateUser(this.editingUserId, {
            roleId,
            name,
            username,
            password: password || undefined,
            active: this.userForm.active
          })
        );
        this.actionMessage = 'Usuario actualizado correctamente.';
      } else {
        await firstValueFrom(
          this.api.createUser({
            roleId,
            name,
            username,
            password,
            active: this.userForm.active
          })
        );
        this.actionMessage = 'Usuario creado correctamente.';
      }

      this.resetForm();
      this.page = 1;
      await this.loadUsers();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo guardar el usuario.');
    } finally {
      this.formSaving = false;
    }
  }

  /**
   * Suspende o reactiva una cuenta sin borrarla para conservar trazabilidad y evitar que una baja
   * operacional implique perder el historial del usuario dentro del sistema administrativo.
   */
  protected async toggleUserActive(item: AdminUser): Promise<void> {
    this.savingId = item.id;
    this.actionMessage = null;

    try {
      await firstValueFrom(this.api.setUserActive(item.id, !item.active));
      this.actionMessage = 'Estado operativo del usuario actualizado.';
      await this.loadUsers();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo completar la accion.');
    } finally {
      this.savingId = null;
    }
  }

  /**
   * Carga el catalogo oficial de roles del backend para que el formulario no duplique nombres ni
   * ids de permiso que puedan cambiar fuera del frontend.
   */
  private async loadRoles(): Promise<void> {
    try {
      this.roles = await firstValueFrom(this.api.listRoles({ sort: 'name', order: 'asc' }));
    } catch (error) {
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudieron cargar los roles.');
    }
  }

  /**
   * Lee la bandeja paginada de usuarios administrativos y sincroniza la paginacion local para que
   * el mantenimiento de accesos use la misma fuente de verdad que el backend protegido.
   */
  private async loadUsers(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const response = await firstValueFrom(
        this.api.listUsers({
          q: this.searchTerm.trim() || undefined,
          page: this.page,
          size: 10,
          sort: 'createdAt',
          order: 'desc'
        })
      );

      this.items = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
      this.total = response.totalItems;
    } catch (error) {
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudieron cargar los usuarios.');
      this.items = [];
      this.total = 0;
      this.totalPages = 1;
    } finally {
      this.loading = false;
    }
  }

  /**
   * Reinicia el formulario en estado de alta con `active` encendido para que la creacion de nuevas
   * cuentas mantenga la expectativa operativa normal de quedar habilitadas tras el alta.
   */
  private createEmptyForm(): UserFormState {
    return {
      roleId: null,
      name: '',
      username: '',
      password: '',
      active: true
    };
  }
}
