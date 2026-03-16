import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminInventoryMovement, AdminMovementType } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { formatAdminMovementType } from '../../shared/utils/admin-format.utils';

@Component({
  selector: 'app-admin-inventory-movements-page',
  imports: [CommonModule, DatePipe, FormsModule],
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap:24px;">
        <div>
          <h1 class="admin-title">Inventario / Movimientos</h1>
          <p class="admin-copy">
            Historial real de entradas, salidas, ajustes y devoluciones.
          </p>
        </div>

        <form class="admin-panel" (ngSubmit)="applyFilters()" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;">
          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Tipo</span>
            <select
              [(ngModel)]="selectedType"
              name="selectedType"
              style="padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            >
              <option [ngValue]="null">Todos</option>
              <option *ngFor="let type of movementTypes" [ngValue]="type">{{ movementTypeLabel(type) }}</option>
            </select>
          </label>
          <button class="admin-button admin-button--primary" type="submit" [disabled]="loading">Aplicar</button>
          <button class="admin-button admin-button--secondary" type="button" (click)="resetFilters()">Limpiar</button>
        </form>

        <div *ngIf="errorMessage" class="admin-panel" style="border-color: rgba(220, 38, 38, 0.22); color: var(--admin-danger);">
          {{ errorMessage }}
        </div>

        <article class="admin-panel" *ngIf="items.length > 0; else emptyState">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>SKU</th>
                <th>Cantidad</th>
                <th>Motivo</th>
                <th>Usuario</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of items">
                <td>{{ item.createdAt | date: 'short' }}</td>
                <td>{{ movementTypeLabel(item.type) }}</td>
                <td>
                  <strong style="font-family:var(--font-mono);">{{ item.sku.skuCode }}</strong>
                  <div class="admin-copy">{{ item.sku.product.name }}</div>
                </td>
                <td>{{ item.quantity }}</td>
                <td>{{ item.reason || item.reasonCode || 'Sin motivo' }}</td>
                <td>{{ item.createdBy?.username || 'Sistema' }}</td>
              </tr>
            </tbody>
          </table>

          <div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:18px;">
            <button class="admin-button admin-button--secondary" type="button" [disabled]="page <= 1 || loading" (click)="goToPage(page - 1)">
              Pagina anterior
            </button>
            <span class="admin-badge">Pagina {{ page }} de {{ totalPages }}</span>
            <button class="admin-button admin-button--secondary" type="button" [disabled]="page >= totalPages || loading" (click)="goToPage(page + 1)">
              Siguiente pagina
            </button>
          </div>
        </article>

        <ng-template #emptyState>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">
              {{ loading ? 'Cargando movimientos...' : 'No hay movimientos para esos filtros.' }}
            </h2>
            <p class="admin-copy">Cuando existan movimientos operativos, apareceran aqui.</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Lista movimientos de inventario con un estado inicial coherente para que la tabla historica no
 * muestre un vacio transitorio mientras se resuelve la paginacion del backend.
 */
export class AdminInventoryMovementsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly movementTypes: AdminMovementType[] = [
    'ENTRADA',
    'SALIDA',
    'AJUSTE',
    'DEVOLUCION'
  ];

  protected items: AdminInventoryMovement[] = [];
  protected selectedType: AdminMovementType | null = null;
  protected loading = true;
  protected errorMessage: string | null = null;
  protected page = 1;
  protected totalPages = 1;

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected async applyFilters(): Promise<void> {
    this.page = 1;
    await this.load();
  }

  protected async resetFilters(): Promise<void> {
    this.selectedType = null;
    this.page = 1;
    await this.load();
  }

  protected async goToPage(page: number): Promise<void> {
    this.page = page;
    await this.load();
  }

  protected movementTypeLabel(type: AdminMovementType): string {
    return formatAdminMovementType(type);
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const response = await firstValueFrom(
        this.api.listInventoryMovements({
          type: this.selectedType,
          page: this.page,
          size: 10,
          sort: 'createdAt',
          order: 'desc'
        })
      );
      this.items = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
    } catch (error) {
      this.items = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudieron cargar los movimientos.');
    } finally {
      this.loading = false;
    }
  }
}
