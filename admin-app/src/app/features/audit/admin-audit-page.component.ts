import { CommonModule, DatePipe, JsonPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminAuditLog } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';

@Component({
  selector: 'app-admin-audit-page',
  imports: [CommonModule, DatePipe, FormsModule, JsonPipe],
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap: 24px;">
        <div>
          <h1 class="admin-title">Auditoria</h1>
          <p class="admin-copy">
            Consulta la trazabilidad de acciones sensibles de la operacion administrativa.
          </p>
        </div>

        <form class="admin-panel admin-grid admin-grid-4" (ngSubmit)="applyFilters()">
          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Modulo</span>
            <input
              [(ngModel)]="module"
              name="module"
              placeholder="catalogo, ventas, pedidos..."
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Accion</span>
            <input
              [(ngModel)]="action"
              name="action"
              placeholder="crear producto, actualizar venta..."
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Referencia</span>
            <input
              [(ngModel)]="requestId"
              name="requestId"
              placeholder="7f9a3c2b..."
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;">
            <button class="admin-button admin-button--primary" type="submit" [disabled]="loading">
              Aplicar
            </button>
            <button class="admin-button admin-button--secondary" type="button" (click)="resetFilters()">
              Limpiar
            </button>
          </div>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Desde</span>
            <input
              [(ngModel)]="from"
              name="from"
              type="date"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Hasta</span>
            <input
              [(ngModel)]="to"
              name="to"
              type="date"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Entidad</span>
            <input
              [(ngModel)]="entityType"
              name="entityType"
              placeholder="producto, pedido, venta..."
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Usuario</span>
            <input
              [(ngModel)]="userIdInput"
              name="userIdInput"
              type="number"
              min="1"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>
        </form>

        <div
          *ngIf="errorMessage"
          class="admin-panel"
          style="border-color: rgba(220, 38, 38, 0.22); color: var(--admin-danger);"
        >
          {{ errorMessage }}
        </div>

        <article class="admin-panel" *ngIf="items.length > 0; else emptyState">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">
            <strong>{{ total }} eventos</strong>
            <span class="admin-badge">Pagina {{ page }} de {{ totalPages }}</span>
          </div>

          <table class="admin-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Modulo</th>
                <th>Accion</th>
                <th>Entidad</th>
                <th>Actor</th>
                <th>Resumen</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of items">
                <td>{{ item.createdAt | date: 'short' }}</td>
                <td>{{ item.module }}</td>
                <td>{{ item.action }}</td>
                <td>{{ item.entityType }}{{ item.entityId ? (' #' + item.entityId) : '' }}</td>
                <td>{{ item.user?.username || 'Sistema' }}</td>
                <td>
                  <strong>{{ item.summary }}</strong>
                  <div class="admin-copy">Referencia {{ item.requestId || 'sin referencia' }}</div>
                  <pre
                    *ngIf="item.metadata"
                    style="margin:8px 0 0;padding:10px;border-radius:10px;background:var(--admin-surface-alt);white-space:pre-wrap;"
                  >{{ item.metadata | json }}</pre>
                </td>
              </tr>
            </tbody>
          </table>

          <div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:18px;">
            <button
              class="admin-button admin-button--secondary"
              type="button"
              [disabled]="page <= 1 || loading"
              (click)="goToPage(page - 1)"
            >
              Pagina anterior
            </button>
            <button
              class="admin-button admin-button--secondary"
              type="button"
              [disabled]="page >= totalPages || loading"
              (click)="goToPage(page + 1)"
            >
              Siguiente pagina
            </button>
          </div>
        </article>

        <ng-template #emptyState>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">
              {{ loading ? 'Cargando auditoria...' : 'No hay eventos para esos filtros.' }}
            </h2>
            <p class="admin-copy">La auditoria se actualiza a medida que se registran acciones de operacion.</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Presenta la trazabilidad administrativa con un estado de arranque estable para que la tabla de
 * auditoria no caiga en errores de cambio de expresion mientras llegan los eventos filtrados.
 */
export class AdminAuditPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected items: AdminAuditLog[] = [];
  protected module = '';
  protected action = '';
  protected requestId = '';
  protected entityType = '';
  protected from = '';
  protected to = '';
  protected userIdInput: number | null = null;
  protected loading = true;
  protected errorMessage: string | null = null;
  protected page = 1;
  protected totalPages = 1;
  protected total = 0;

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected async applyFilters(): Promise<void> {
    this.page = 1;
    await this.load();
  }

  protected async resetFilters(): Promise<void> {
    this.module = '';
    this.action = '';
    this.requestId = '';
    this.entityType = '';
    this.from = '';
    this.to = '';
    this.userIdInput = null;
    this.page = 1;
    await this.load();
  }

  protected async goToPage(page: number): Promise<void> {
    this.page = page;
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const response = await firstValueFrom(
        this.api.listAuditLogs({
          module: this.module.trim() || undefined,
          action: this.action.trim() || undefined,
          requestId: this.requestId.trim() || undefined,
          entityType: this.entityType.trim() || undefined,
          from: this.from || undefined,
          to: this.to || undefined,
          userId: this.userIdInput ?? undefined,
          page: this.page,
          size: 10,
          sort: 'createdAt',
          order: 'desc'
        })
      );
      this.items = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
      this.total = response.total;
    } catch (error) {
      this.items = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar la auditoria.');
    } finally {
      this.loading = false;
    }
  }
}
