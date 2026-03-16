import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminCategory } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminSessionService } from '../../core/auth/admin-session.service';
import { formatAdminBoolean } from '../../shared/utils/admin-format.utils';

type CategoryFormState = {
  name: string;
  description: string;
  published: boolean;
};

@Component({
  selector: 'app-admin-categories-page',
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
    .admin-field textarea {
      width: 100%;
      padding: 13px 15px;
      border: 1px solid var(--admin-border);
      border-radius: 12px;
      background: var(--admin-surface);
    }

    .admin-field textarea {
      min-height: 110px;
      resize: vertical;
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
          <h1 class="admin-title">Categorias</h1>
          <p class="admin-copy">
            Catalogo administrativo de categorias con control de activacion y publicacion.
          </p>
        </div>

        <article class="admin-panel" *ngIf="canManageCategories(); else readOnlyCatalog">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">
                {{ editingCategoryId ? 'Editar categoria #' + editingCategoryId : 'Registrar categoria' }}
              </h2>
              <p class="admin-copy" style="margin:0;">
                Crea o ajusta familias comerciales antes de tocar productos y SKUs.
              </p>
            </div>
            <span class="admin-badge">{{ editingCategoryId ? 'Guardar cambios' : 'Crear categoria' }}</span>
          </div>

          <form class="admin-form-grid admin-form-grid--2" style="margin-top:18px;" (ngSubmit)="saveCategory()">
            <label class="admin-field">
              <span>Nombre</span>
              <input [(ngModel)]="categoryForm.name" name="categoryName" placeholder="Sensores y actuadores" />
            </label>

            <label class="admin-field admin-field--full">
              <span>Descripcion</span>
              <textarea
                [(ngModel)]="categoryForm.description"
                name="categoryDescription"
                placeholder="Familia comercial para sensores, modulos y actuadores."
              ></textarea>
            </label>

            <label class="admin-inline-check">
              <input [(ngModel)]="categoryForm.published" name="categoryPublished" type="checkbox" />
              <span>Publicar en storefront</span>
            </label>

            <div class="admin-form-actions">
              <button class="admin-button admin-button--primary" type="submit" [disabled]="formSaving">
                {{ formSaving ? 'Guardando...' : editingCategoryId ? 'Guardar cambios' : 'Crear categoria' }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetForm()">
                Limpiar
              </button>
            </div>
          </form>
        </article>

        <ng-template #readOnlyCatalog>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">Modo consulta</h2>
            <p class="admin-copy" style="margin:0;">
              Solo el rol <code>ADMIN</code> puede crear o editar categorias.
            </p>
          </article>
        </ng-template>

        <form class="admin-panel" (ngSubmit)="applyFilters()" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;">
          <label style="flex:1 1 320px;">
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Buscar</span>
            <input
              [(ngModel)]="searchTerm"
              name="searchTerm"
              placeholder="Nombre o descripcion de categoria..."
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            <button class="admin-button admin-button--primary" type="submit" [disabled]="loading">
              Aplicar
            </button>
            <button class="admin-button admin-button--secondary" type="button" (click)="resetFilters()">
              Limpiar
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
                <th>Categoria</th>
                <th>Descripcion</th>
                <th>Estado</th>
                <th>Publicacion</th>
                <th>Actualizada</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of items">
                <td>
                  <strong>{{ item.name }}</strong>
                  <div class="admin-copy">#{{ item.id }}</div>
                </td>
                <td>{{ item.description || 'Sin descripcion' }}</td>
                <td>{{ booleanLabel(item.active, 'Activa', 'Inactiva') }}</td>
                <td>{{ booleanLabel(item.published, 'Publicada', 'Oculta') }}</td>
                <td>{{ item.updatedAt | date: 'short' }}</td>
                <td>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;" *ngIf="canManageCategories(); else readOnlyActions">
                    <button class="admin-button admin-button--secondary" type="button" (click)="editCategory(item)">
                      Editar
                    </button>
                    <button
                      class="admin-button admin-button--secondary"
                      type="button"
                      [disabled]="savingId === item.id"
                      (click)="toggleCategoryActive(item)"
                    >
                      {{ item.active ? 'Desactivar' : 'Activar' }}
                    </button>
                    <button
                      class="admin-button admin-button--secondary"
                      type="button"
                      [disabled]="savingId === item.id"
                      (click)="toggleCategoryPublished(item)"
                    >
                      {{ item.published ? 'Ocultar' : 'Publicar' }}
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
              {{ loading ? 'Cargando categorias...' : 'No hay categorias para esos filtros.' }}
            </h2>
            <p class="admin-copy">Ajusta los filtros o registra categorias para ver resultados aqui.</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Mantiene el maestro de categorias con un estado inicial de carga consistente para evitar que la
 * primera pintura alterne entre vacio y datos reales mientras responde la API.
 */
export class AdminCategoriesPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly session = inject(AdminSessionService);

  protected items: AdminCategory[] = [];
  protected categoryForm: CategoryFormState = this.createEmptyForm();
  protected editingCategoryId: number | null = null;
  protected searchTerm = '';
  protected loading = true;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;
  protected savingId: number | null = null;
  protected formSaving = false;
  protected page = 1;
  protected totalPages = 1;
  protected total = 0;

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected canManageCategories(): boolean {
    return this.session.hasAnyRole(['ADMIN']);
  }

  protected booleanLabel(value: boolean, positive: string, negative: string): string {
    return formatAdminBoolean(value, positive, negative);
  }

  protected async applyFilters(): Promise<void> {
    this.page = 1;
    await this.load();
  }

  protected async resetFilters(): Promise<void> {
    this.searchTerm = '';
    this.page = 1;
    await this.load();
  }

  protected async goToPage(page: number): Promise<void> {
    this.page = page;
    await this.load();
  }

  protected editCategory(item: AdminCategory): void {
    this.editingCategoryId = item.id;
    this.categoryForm = {
      name: item.name,
      description: item.description ?? '',
      published: item.published
    };
    this.actionMessage = null;
  }

  protected resetForm(): void {
    this.editingCategoryId = null;
    this.categoryForm = this.createEmptyForm();
  }

  protected async saveCategory(): Promise<void> {
    const name = this.categoryForm.name.trim();
    if (name.length < 2) {
      this.actionMessage = 'La categoria necesita un nombre de al menos 2 caracteres.';
      return;
    }

    this.formSaving = true;
    this.actionMessage = null;

    try {
      if (this.editingCategoryId) {
        await firstValueFrom(
          this.api.updateCategory(this.editingCategoryId, {
            name,
            description: this.optionalText(this.categoryForm.description),
            published: this.categoryForm.published
          })
        );
        this.actionMessage = 'Categoria actualizada correctamente.';
      } else {
        await firstValueFrom(
          this.api.createCategory({
            name,
            description: this.optionalText(this.categoryForm.description),
            published: this.categoryForm.published
          })
        );
        this.actionMessage = 'Categoria creada correctamente.';
      }

      this.resetForm();
      this.page = 1;
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo guardar la categoria.');
    } finally {
      this.formSaving = false;
    }
  }

  protected async toggleCategoryActive(item: AdminCategory): Promise<void> {
    this.savingId = item.id;
    this.actionMessage = null;

    try {
      await firstValueFrom(this.api.setCategoryActive(item.id, !item.active));
      this.actionMessage = 'Estado operativo de categoria actualizado.';
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo completar la accion.');
    } finally {
      this.savingId = null;
    }
  }

  protected async toggleCategoryPublished(item: AdminCategory): Promise<void> {
    this.savingId = item.id;
    this.actionMessage = null;

    try {
      await firstValueFrom(this.api.setCategoryPublished(item.id, !item.published));
      this.actionMessage = 'Publicacion de categoria actualizada.';
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo completar la accion.');
    } finally {
      this.savingId = null;
    }
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const response = await firstValueFrom(
        this.api.listCategories({
          q: this.searchTerm.trim() || undefined,
          page: this.page,
          size: 10,
          sort: 'name',
          order: 'asc'
        })
      );
      this.items = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
      this.total = response.total;
    } catch (error) {
      this.items = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar el modulo de categorias.');
    } finally {
      this.loading = false;
    }
  }

  private createEmptyForm(): CategoryFormState {
    return {
      name: '',
      description: '',
      published: false
    };
  }

  private optionalText(value: string): string | undefined {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }
}
