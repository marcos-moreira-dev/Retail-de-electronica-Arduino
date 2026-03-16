import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import {
  AdminOrderChannel,
  AdminReportLowStock,
  AdminReportPendingOrders,
  AdminReportSalesDaily,
  AdminReportTopCustomers,
  AdminReportTopProducts
} from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';

@Component({
  selector: 'app-admin-reports-page',
  imports: [CommonModule, CurrencyPipe, DatePipe, FormsModule],
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap: 24px;">
        <div>
          <h1 class="admin-title">Reportes</h1>
          <p class="admin-copy">
            Consola operativa con reportes reales de ventas, clientes, inventario y pendientes.
          </p>
        </div>

        <form class="admin-panel admin-grid admin-grid-4" (ngSubmit)="reload()">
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
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Top limite</span>
            <input
              [(ngModel)]="topLimit"
              name="topLimit"
              type="number"
              min="1"
              max="50"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;">
            <button class="admin-button admin-button--primary" type="submit" [disabled]="loading">
              Recargar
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

        <div class="admin-grid admin-grid-4">
          <article class="admin-panel">
            <strong>Ventas diarias</strong>
            <p class="admin-copy" style="margin-top:10px;">
              {{ salesDaily?.items?.length || 0 }} dias con datos
            </p>
          </article>

          <article class="admin-panel">
            <strong>Top productos</strong>
            <p class="admin-copy" style="margin-top:10px;">
              {{ topProducts?.items?.length || 0 }} filas consultadas
            </p>
          </article>

          <article class="admin-panel">
            <strong>Bajo stock</strong>
            <p class="admin-copy" style="margin-top:10px;">
              {{ lowStock?.items?.length || 0 }} SKUs alertados
            </p>
          </article>

          <article class="admin-panel">
            <strong>Pedidos pendientes</strong>
            <p class="admin-copy" style="margin-top:10px;">
              {{ pendingOrders?.total || 0 }} pedidos en seguimiento
            </p>
          </article>
        </div>

        <article class="admin-panel">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px;">
            <h2 style="margin:0;font-family:var(--font-display);">Ventas diarias</h2>
            <span class="admin-badge">{{ salesDaily?.from || 'Sin fecha' }} / {{ salesDaily?.to || 'Sin fecha' }}</span>
          </div>
          <table class="admin-table" *ngIf="salesDaily?.items?.length; else noSalesDaily">
            <thead>
              <tr>
                <th>Dia</th>
                <th>Ventas</th>
                <th>Total items</th>
                <th>Total cobrado</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of salesDaily?.items">
                <td>{{ item.day }}</td>
                <td>{{ item.totalSales }}</td>
                <td>{{ item.itemsTotal | currency: 'USD' }}</td>
                <td>{{ item.paidTotal | currency: 'USD' }}</td>
              </tr>
            </tbody>
          </table>
          <ng-template #noSalesDaily>
            <p class="admin-copy">{{ loading ? 'Cargando reporte...' : 'Sin datos de ventas diarias.' }}</p>
          </ng-template>
        </article>

        <div class="admin-grid admin-grid-2">
          <article class="admin-panel">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Top productos</h2>
            <table class="admin-table" *ngIf="topProducts?.items?.length; else noTopProducts">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>SKU</th>
                  <th>Unidades</th>
                  <th>Dinero</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of topProducts?.items">
                  <td>{{ item.productName }}</td>
                  <td>{{ item.skuCode }}</td>
                  <td>{{ item.unitsSold }}</td>
                  <td>{{ item.moneySold | currency: 'USD' }}</td>
                </tr>
              </tbody>
            </table>
            <ng-template #noTopProducts>
              <p class="admin-copy">{{ loading ? 'Cargando ranking...' : 'Sin ranking de productos.' }}</p>
            </ng-template>
          </article>

          <article class="admin-panel">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Top clientes</h2>
            <table class="admin-table" *ngIf="topCustomers?.items?.length; else noTopCustomers">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Telefono</th>
                  <th>Ventas</th>
                  <th>Gasto</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of topCustomers?.items">
                  <td>{{ item.fullName }}</td>
                  <td>{{ item.phone || 'Sin telefono' }}</td>
                  <td>{{ item.totalSales }}</td>
                  <td>{{ item.moneySpent | currency: 'USD' }}</td>
                </tr>
              </tbody>
            </table>
            <ng-template #noTopCustomers>
              <p class="admin-copy">{{ loading ? 'Cargando clientes...' : 'Sin ranking de clientes.' }}</p>
            </ng-template>
          </article>
        </div>

        <div class="admin-grid admin-grid-2">
          <article class="admin-panel">
            <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px;">
              <h2 style="margin:0;font-family:var(--font-display);">Bajo stock</h2>
              <label>
                <span class="admin-copy" style="display:block;margin-bottom:8px;">Umbral</span>
                <input
                  [(ngModel)]="lowStockThreshold"
                  name="lowStockThreshold"
                  type="number"
                  min="0"
                  style="padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
                />
              </label>
            </div>
            <table class="admin-table" *ngIf="lowStock?.items?.length; else noLowStock">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Producto</th>
                  <th>Stock</th>
                  <th>Minimo</th>
                  <th>Umbral</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of lowStock?.items">
                  <td>{{ item.skuCode }}</td>
                  <td>{{ item.productName || 'Sin producto' }}</td>
                  <td>{{ item.currentStock }}</td>
                  <td>{{ item.minStock }}</td>
                  <td>{{ item.effectiveThreshold }}</td>
                </tr>
              </tbody>
            </table>
            <ng-template #noLowStock>
              <p class="admin-copy">{{ loading ? 'Cargando inventario...' : 'Sin alertas de bajo stock.' }}</p>
            </ng-template>
          </article>

          <article class="admin-panel">
            <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px;">
              <h2 style="margin:0;font-family:var(--font-display);">Pedidos pendientes</h2>
              <label>
                <span class="admin-copy" style="display:block;margin-bottom:8px;">Canal</span>
                <select
                  [(ngModel)]="pendingChannel"
                  name="pendingChannel"
                  style="padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
                >
                  <option [ngValue]="null">Todos</option>
                  <option *ngFor="let channel of channels" [ngValue]="channel">{{ channel }}</option>
                </select>
              </label>
            </div>
            <table class="admin-table" *ngIf="pendingOrders?.items?.length; else noPendingOrders">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Estado</th>
                  <th>Items</th>
                  <th>Actualizado</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of pendingOrders?.items">
                  <td>{{ item.publicCode || ('PED-' + item.orderId) }}</td>
                  <td>{{ item.customer?.fullName || 'Sin cliente' }}</td>
                  <td>{{ item.status }}</td>
                  <td>{{ item.itemsCount }}</td>
                  <td>{{ item.updatedAt | date: 'short' }}</td>
                </tr>
              </tbody>
            </table>
            <ng-template #noPendingOrders>
              <p class="admin-copy">{{ loading ? 'Cargando pendientes...' : 'Sin pedidos pendientes.' }}</p>
            </ng-template>
          </article>
        </div>
      </div>
    </section>
  `
})
/**
 * Reune reportes operativos heterogeneos y arranca en modo de carga para que cada bloque espere
 * la respuesta real del backend antes de decidir si debe renderizar una tabla o un vacio genuino.
 */
export class AdminReportsPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly channels: AdminOrderChannel[] = ['WEB', 'WHATSAPP', 'MOSTRADOR'];

  protected salesDaily: AdminReportSalesDaily | null = null;
  protected topProducts: AdminReportTopProducts | null = null;
  protected lowStock: AdminReportLowStock | null = null;
  protected topCustomers: AdminReportTopCustomers | null = null;
  protected pendingOrders: AdminReportPendingOrders | null = null;
  protected from = '';
  protected to = '';
  protected topLimit = 10;
  protected lowStockThreshold: number | null = null;
  protected pendingChannel: AdminOrderChannel | null = null;
  protected loading = true;
  protected errorMessage: string | null = null;

  async ngOnInit(): Promise<void> {
    await this.loadReports();
  }

  /**
   * Fuerza una recarga completa de todos los agregados para mantener la pantalla sincronizada
   * cuando cambian fechas, limites o filtros contextuales del reporte.
   */
  protected async reload(): Promise<void> {
    await this.loadReports();
  }

  protected async resetFilters(): Promise<void> {
    this.from = '';
    this.to = '';
    this.topLimit = 10;
    this.lowStockThreshold = null;
    this.pendingChannel = null;
    await this.loadReports();
  }

  /**
   * Resuelve cada agregado por separado para que un reporte lento no deje toda la consola en
   * estado de carga y la vista pueda mostrar resultados parciales cuando existan.
   */
  private async loadReports(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const [salesDaily, topProducts, lowStock, topCustomers, pendingOrders] = await Promise.allSettled([
        firstValueFrom(
          this.api.getSalesDailyReport({
            from: this.from || undefined,
            to: this.to || undefined
          })
        ),
        firstValueFrom(
          this.api.getTopProductsReport({
            from: this.from || undefined,
            to: this.to || undefined,
            limit: this.topLimit,
            mode: 'units'
          })
        ),
        firstValueFrom(
          this.api.getLowStockReport({
            threshold: this.lowStockThreshold ?? undefined
          })
        ),
        firstValueFrom(
          this.api.getTopCustomersReport({
            from: this.from || undefined,
            to: this.to || undefined,
            limit: this.topLimit
          })
        ),
        firstValueFrom(
          this.api.getPendingOrdersReport({
            channel: this.pendingChannel
          })
        )
      ]);

      this.salesDaily = salesDaily.status === 'fulfilled' ? salesDaily.value : null;
      this.topProducts = topProducts.status === 'fulfilled' ? topProducts.value : null;
      this.lowStock = lowStock.status === 'fulfilled' ? lowStock.value : null;
      this.topCustomers = topCustomers.status === 'fulfilled' ? topCustomers.value : null;
      this.pendingOrders = pendingOrders.status === 'fulfilled' ? pendingOrders.value : null;

      const firstRejected = [salesDaily, topProducts, lowStock, topCustomers, pendingOrders].find(
        (result) => result.status === 'rejected'
      );

      this.errorMessage = firstRejected
        ? resolveAdminApiErrorMessage(firstRejected.reason, 'No se pudieron cargar los reportes.')
        : null;
    } catch (error) {
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudieron cargar los reportes.');
    } finally {
      this.loading = false;
    }
  }
}
