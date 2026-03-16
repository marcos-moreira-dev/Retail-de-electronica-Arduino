import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import {
  AdminOrderListItem,
  AdminOrderStatus,
  AdminShippingStatus,
  AdminShippingType
} from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import {
  formatAdminOrderChannel,
  formatAdminOrderStatus,
  formatAdminShippingStatus,
  formatAdminShippingType
} from '../../shared/utils/admin-format.utils';

type ShippingPresenceFilter = 'ALL' | 'WITH' | 'WITHOUT';

@Component({
  selector: 'app-admin-logistics-page',
  imports: [CommonModule, DatePipe, FormsModule, RouterLink],
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap: 24px;">
        <div>
          <h1 class="admin-title">Logistica</h1>
          <p class="admin-copy">
            Seguimiento operativo de pedidos con shipping, retiro y documentos que todavia requieren gestion.
          </p>
        </div>

        <div class="admin-grid admin-grid-4">
          <article class="admin-panel" style="background: var(--admin-surface-alt);">
            <strong>Pedidos cargados</strong>
            <p class="admin-copy" style="margin:10px 0 0;">{{ orders.length }}</p>
          </article>

          <article class="admin-panel" style="background: var(--admin-surface-alt);">
            <strong>Sin shipping</strong>
            <p class="admin-copy" style="margin:10px 0 0;">{{ ordersWithoutShipping() }}</p>
          </article>

          <article class="admin-panel" style="background: var(--admin-surface-alt);">
            <strong>Shipping pendiente</strong>
            <p class="admin-copy" style="margin:10px 0 0;">{{ pendingShippingCount() }}</p>
          </article>

          <article class="admin-panel" style="background: var(--admin-surface-alt);">
            <strong>En ruta</strong>
            <p class="admin-copy" style="margin:10px 0 0;">{{ enRouteShippingCount() }}</p>
          </article>
        </div>

        <form class="admin-panel admin-grid admin-grid-4" (ngSubmit)="applyFilters()">
          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Buscar</span>
            <input
              [(ngModel)]="searchTerm"
              name="searchTerm"
              placeholder="pedido, cliente, direccion o SKU"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Estado de pedido</span>
            <select
              [(ngModel)]="selectedOrderStatus"
              name="selectedOrderStatus"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            >
              <option [ngValue]="null">Todos</option>
              <option *ngFor="let status of orderStatuses" [ngValue]="status">{{ orderStatusLabel(status) }}</option>
            </select>
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Presencia de shipping</span>
            <select
              [(ngModel)]="shippingPresence"
              name="shippingPresence"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            >
              <option [ngValue]="'ALL'">Todos</option>
              <option [ngValue]="'WITH'">Con shipping</option>
              <option [ngValue]="'WITHOUT'">Sin shipping</option>
            </select>
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Tipo de shipping</span>
            <select
              [(ngModel)]="selectedShippingType"
              name="selectedShippingType"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            >
              <option [ngValue]="null">Todos</option>
              <option *ngFor="let type of shippingTypes" [ngValue]="type">{{ shippingTypeLabel(type) }}</option>
            </select>
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Estado de shipping</span>
            <select
              [(ngModel)]="selectedShippingStatus"
              name="selectedShippingStatus"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            >
              <option [ngValue]="null">Todos</option>
              <option *ngFor="let status of shippingStatuses" [ngValue]="status">
                {{ shippingStatusLabel(status) }}
              </option>
            </select>
          </label>

          <div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;">
            <button class="admin-button admin-button--primary" type="submit" [disabled]="loading">
              Aplicar filtros
            </button>
            <button class="admin-button admin-button--secondary" type="button" (click)="resetFilters()">
              Limpiar
            </button>
          </div>
        </form>

        <div
          *ngIf="errorMessage"
          class="admin-panel"
          style="border-color: rgba(220, 38, 38, 0.22); color: var(--admin-danger);"
        >
          {{ errorMessage }}
        </div>

        <article class="admin-panel" *ngIf="orders.length > 0; else emptyState">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">
            <strong>{{ total }} pedidos encontrados</strong>
            <span class="admin-badge">Pagina {{ page }} de {{ totalPages }}</span>
          </div>

          <table class="admin-table">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Estado</th>
                <th>Shipping</th>
                <th>Contacto</th>
                <th>Destino / ETA</th>
                <th>Actualizado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let order of orders">
                <td>
                  <strong style="display:block;font-family:var(--font-mono);">
                    {{ order.publicCode || ('PED-' + order.id) }}
                  </strong>
                  <span class="admin-copy">
                    {{ orderChannelLabel(order.channel) }} / {{ order.items.length }} items
                  </span>
                </td>
                <td>
                  <strong>{{ order.customer?.fullName || 'Cliente no asociado' }}</strong>
                  <div class="admin-copy">{{ order.customer?.phone || order.customer?.email || 'Sin contacto' }}</div>
                </td>
                <td>{{ orderStatusLabel(order.status) }}</td>
                <td>{{ shippingSummary(order) }}</td>
                <td>{{ shippingContact(order) }}</td>
                <td>
                  <strong>{{ shippingAddress(order) }}</strong>
                  <div class="admin-copy">{{ shippingEta(order) }}</div>
                </td>
                <td>{{ order.updatedAt | date: 'short' }}</td>
                <td>
                  <a class="admin-button admin-button--secondary" [routerLink]="['/pedidos', order.id]">
                    Gestionar
                  </a>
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
              {{ loading ? 'Cargando logistica...' : 'No hay pedidos logisticos para esos filtros.' }}
            </h2>
            <p class="admin-copy">
              Ajusta criterios o crea shipping desde el detalle de pedido para ver resultados aqui.
            </p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Presenta la bandeja logistica con un arranque estable para que los contadores y tarjetas de
 * shipping no entren en estados vacios artificiales antes de leer pedidos reales.
 */
export class AdminLogisticsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly orderStatuses: AdminOrderStatus[] = [
    'BORRADOR',
    'CONFIRMADO',
    'EMPACADO',
    'ENVIADO',
    'ENTREGADO',
    'CANCELADO'
  ];
  protected readonly shippingTypes: AdminShippingType[] = ['ENVIO', 'RETIRO'];
  protected readonly shippingStatuses: AdminShippingStatus[] = ['PENDIENTE', 'EN_RUTA', 'ENTREGADO'];

  protected orders: AdminOrderListItem[] = [];
  protected searchTerm = '';
  protected selectedOrderStatus: AdminOrderStatus | null = null;
  protected selectedShippingType: AdminShippingType | null = null;
  protected selectedShippingStatus: AdminShippingStatus | null = null;
  protected shippingPresence: ShippingPresenceFilter = 'ALL';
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
    this.searchTerm = '';
    this.selectedOrderStatus = null;
    this.selectedShippingType = null;
    this.selectedShippingStatus = null;
    this.shippingPresence = 'ALL';
    this.page = 1;
    await this.load();
  }

  protected async goToPage(page: number): Promise<void> {
    this.page = page;
    await this.load();
  }

  protected orderStatusLabel(status: AdminOrderStatus): string {
    return formatAdminOrderStatus(status);
  }

  protected orderChannelLabel(channel: AdminOrderListItem['channel']): string {
    return formatAdminOrderChannel(channel);
  }

  protected shippingTypeLabel(type: AdminShippingType): string {
    return formatAdminShippingType(type);
  }

  protected shippingStatusLabel(status: AdminShippingStatus): string {
    return formatAdminShippingStatus(status);
  }

  protected shippingSummary(order: AdminOrderListItem): string {
    if (!order.shipping) {
      return 'Sin shipping';
    }

    return `${this.shippingTypeLabel(order.shipping.type)} / ${this.shippingStatusLabel(order.shipping.status)}`;
  }

  protected shippingContact(order: AdminOrderListItem): string {
    return order.shipping?.contact || order.shipping?.contactEmail || 'Sin contacto';
  }

  protected shippingAddress(order: AdminOrderListItem): string {
    if (!order.shipping) {
      return 'Configura shipping';
    }

    return order.shipping.address || order.shipping.reference || 'Sin direccion';
  }

  protected shippingEta(order: AdminOrderListItem): string {
    return order.shipping?.estimatedDeliveryLabel || 'Sin ETA';
  }

  protected ordersWithoutShipping(): number {
    return this.orders.filter((order) => !order.shipping).length;
  }

  protected pendingShippingCount(): number {
    return this.orders.filter((order) => order.shipping?.status === 'PENDIENTE').length;
  }

  protected enRouteShippingCount(): number {
    return this.orders.filter((order) => order.shipping?.status === 'EN_RUTA').length;
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const response = await firstValueFrom(
        this.api.listOrders({
          q: this.searchTerm.trim() || undefined,
          status: this.selectedOrderStatus,
          shippingType: this.selectedShippingType,
          shippingStatus: this.selectedShippingStatus,
          hasShipping:
            this.shippingPresence === 'WITH'
              ? true
              : this.shippingPresence === 'WITHOUT'
                ? false
                : null,
          page: this.page,
          size: 12,
          sort: 'updatedAt',
          order: 'desc'
        })
      );

      this.orders = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
      this.total = response.total;
    } catch (error) {
      this.orders = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudieron cargar los pedidos logisticos.');
    } finally {
      this.loading = false;
    }
  }
}
