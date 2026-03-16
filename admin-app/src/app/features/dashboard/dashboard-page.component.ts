import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminDashboardSummary } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminAssetPlaceholderComponent } from '../../shared/ui/admin-asset-placeholder.component';
import { alertToneClass } from '../../shared/utils/admin-format.utils';

@Component({
  selector: 'app-dashboard-page',
  imports: [CommonModule, AdminAssetPlaceholderComponent],
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap:24px;">
        <div class="admin-grid admin-grid-2" style="align-items:start;">
          <div>
            <h1 class="admin-title">Dashboard operativo</h1>
            <p class="admin-copy">
              Sigue ventas, pedidos y alertas clave de la operacion diaria.
            </p>
            <p class="admin-copy" style="margin-top:14px;">
              Usa este panel para detectar pendientes comerciales, alertas de stock y focos de seguimiento.
            </p>
          </div>

          <app-admin-asset-placeholder
            title="Visual operativo del dashboard"
            path="admin-app/public/images/dashboard/dashboard-operations-panel.webp"
            size="wide"
          />
        </div>

        <div
          *ngIf="errorMessage"
          class="admin-panel"
          style="border-color: rgba(220, 38, 38, 0.22); color: var(--admin-danger);"
        >
          <strong>No se pudo cargar el dashboard.</strong>
          <p style="margin:10px 0 0;">{{ errorMessage }}</p>
          <button
            class="admin-button"
            style="margin-top:16px;"
            type="button"
            (click)="reload()"
            [disabled]="loading"
          >
            {{ loading ? 'Recargando...' : 'Intentar de nuevo' }}
          </button>
        </div>

        <div class="admin-grid admin-grid-4" *ngIf="kpis.length > 0; else kpiState">
          <article class="admin-panel admin-kpi" *ngFor="let kpi of kpis">
            <span class="admin-copy">{{ kpi.label }}</span>
            <strong>{{ kpi.value }}</strong>
            <span class="admin-badge">{{ kpi.note }}</span>
          </article>
        </div>

        <ng-template #kpiState>
          <div class="admin-grid admin-grid-2" style="align-items:start;">
            <article class="admin-panel">
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">
                {{ loading ? 'Cargando dashboard...' : 'No hay KPIs para mostrar.' }}
              </h2>
              <p class="admin-copy">
                {{ loading
                  ? 'Estamos actualizando los indicadores de la operacion.'
                  : 'Todavia no hay indicadores disponibles para este corte. Puedes recargar ahora.' }}
              </p>
              <button
                class="admin-button"
                style="margin-top:16px;"
                type="button"
                (click)="reload()"
                [disabled]="loading"
              >
                {{ loading ? 'Consultando...' : 'Recargar dashboard' }}
              </button>
            </article>

            <app-admin-asset-placeholder
              title="Estado vacio del dashboard"
              path="admin-app/public/images/empty-states/dashboard-empty.svg"
              size="landscape"
              fit="contain"
            />
          </div>
        </ng-template>

        <div class="admin-grid admin-grid-2">
          <article class="admin-panel">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Alertas</h2>
            <div class="admin-grid" *ngIf="alerts.length > 0; else alertsState">
              <div
                class="admin-panel"
                [ngClass]="alert.tone"
                style="background:var(--admin-surface-alt);"
                *ngFor="let alert of alerts"
              >
                <strong>{{ alert.title }}</strong>
                <p class="admin-copy" style="margin-top:10px;">{{ alert.description }}</p>
              </div>
            </div>
            <ng-template #alertsState>
              <p class="admin-copy">No hay alertas activas para los umbrales actuales.</p>
            </ng-template>
          </article>

          <article class="admin-panel" *ngIf="summary">
              <h2 style="margin:0 0 14px;font-family:var(--font-display);">Indicadores aplicados</h2>
              <ul class="admin-copy" style="padding-left:18px;line-height:1.9;">
              <li>Ticket medio {{ summary.kpis.averageTicket ?? 'Sin dato' }}</li>
              <li>Canal modal {{ summary.modes.orderChannel.value || 'Sin dato' }}</li>
              <li>Pedidos pendientes {{ summary.kpis.pendingOrders }}</li>
              <li>Lead time entrega media {{ summary.leadTimes.deliveryHours.average ?? 'Sin dato' }} h</li>
              </ul>
            </article>
          </div>
      </div>
    </section>
  `,
  styles: `
    .admin-alert--critical {
      border-color: rgba(220, 38, 38, 0.2);
    }

    .admin-alert--warning {
      border-color: rgba(217, 119, 6, 0.2);
    }

    .admin-alert--info {
      border-color: rgba(15, 118, 110, 0.2);
    }
  `
})
export class DashboardPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  protected summary: AdminDashboardSummary | null = null;
  protected alerts: Array<{ title: string; description: string; tone: string }> = [];
  protected loading = true;
  protected errorMessage: string | null = null;

  protected get kpis(): Array<{ label: string; value: string; note: string }> {
    if (!this.summary) {
      return [];
    }

    return [
      {
        label: 'Ventas cerradas',
        value: `$${this.summary.kpis.totalRevenue.toFixed(2)}`,
        note: `${this.summary.kpis.closedSales} ventas`
      },
      {
        label: 'Pedidos totales',
        value: String(this.summary.kpis.totalOrders),
        note: `${this.summary.kpis.pendingOrders} pendientes`
      },
      {
        label: 'Pedidos WEB',
        value: String(this.summary.kpis.webOrders),
        note: `${this.summary.kpis.pendingWebOrders} pendientes`
      },
      {
        label: 'Stock bajo',
        value: String(this.summary.kpis.lowStockSkus),
        note: `${this.summary.kpis.pendingPurchases} compras pendientes`
      }
    ];
  }

  async ngOnInit(): Promise<void> {
    await this.loadDashboard();
  }

  protected async reload(): Promise<void> {
    await this.loadDashboard();
  }

  private async loadDashboard(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const [summary, alerts] = await Promise.all([
        firstValueFrom(this.api.getDashboardSummary().pipe(timeout(8000))),
        firstValueFrom(this.api.getDashboardAlerts().pipe(timeout(8000)))
      ]);

      this.summary = summary;
      this.alerts = alerts.items.map((item) => ({
        title: item.title,
        description: item.summary,
        tone: alertToneClass(item)
      }));
      this.errorMessage = null;
    } catch (error) {
      this.summary = null;
      this.alerts = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar el dashboard.');
    } finally {
      this.loading = false;
    }
  }
}
