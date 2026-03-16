import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import {
  AdminCustomer,
  AdminOrderDetail,
  AdminOrderListItem,
  AdminSaleListItem,
  AdminSaleStatus,
  AdminSku
} from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminSessionService } from '../../core/auth/admin-session.service';
import {
  formatAdminSaleStatus,
  parseMoney
} from '../../shared/utils/admin-format.utils';
import { buildAdminIdempotencyKey } from '../../shared/utils/admin-idempotency.util';
import {
  AdminSaleFormFacade,
  SaleFormState,
  SaleItemDraft
} from './admin-sale-form.facade';

@Component({
  selector: 'app-admin-sales-page',
  imports: [CommonModule, CurrencyPipe, DatePipe, FormsModule, RouterLink],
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
    .admin-field textarea,
    .admin-field select {
      width: 100%;
      padding: 13px 15px;
      border: 1px solid var(--admin-border);
      border-radius: 12px;
      background: var(--admin-surface);
    }

    .admin-field textarea {
      min-height: 96px;
      resize: vertical;
    }
  `,
  template: `
    <section class="admin-page">
      <div class="admin-grid" style="gap: 24px;">
        <div>
          <h1 class="admin-title">Ventas</h1>
          <p class="admin-copy">
            Ventas reales con estado, cobros acumulados y acceso al detalle transaccional.
          </p>
        </div>

        <article class="admin-panel" *ngIf="canCreateSales(); else readOnlySaleForm">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">Registrar venta manual</h2>
              <p class="admin-copy" style="margin:0;">
                Crea ventas de mostrador o cierre comercial con cliente opcional, pedido origen e items reales.
              </p>
            </div>
            <span class="admin-badge">Estado inicial ABIERTA</span>
          </div>

          <form class="admin-form-grid" style="margin-top:18px;" (ngSubmit)="saveSale()">
            <div class="admin-form-grid admin-form-grid--2">
              <label class="admin-field">
                <span>Cliente</span>
                <select [(ngModel)]="saleForm.customerId" name="saleCustomerId">
                  <option [ngValue]="null">Consumidor final / sin cliente</option>
                  <option *ngFor="let customer of customerOptions" [ngValue]="customer.id">
                    {{ customer.fullName }}
                  </option>
                </select>
              </label>

              <label class="admin-field">
                <span>Pedido origen</span>
                <select
                  [(ngModel)]="saleForm.orderId"
                  name="saleOrderId"
                  (ngModelChange)="onOrderSelectionChange($event)"
                >
                  <option [ngValue]="null">Sin pedido asociado</option>
                  <option *ngFor="let order of orderOptions" [ngValue]="order.id">
                    {{ order.publicCode || ('PED-' + order.id) }} - {{ order.customer?.fullName || 'Sin cliente' }}
                  </option>
                </select>
              </label>

              <label class="admin-field admin-field--full">
                <span>Notas</span>
                <textarea
                  [(ngModel)]="saleForm.notes"
                  name="saleNotes"
                  placeholder="Observacion comercial, canal de cobro o nota operativa"
                ></textarea>
              </label>
            </div>

            <div
              class="admin-panel"
              style="background:var(--admin-surface-alt);"
              *ngIf="selectedOrderPreview"
            >
              <strong>{{ selectedOrderPreview.publicCode || ('Pedido #' + selectedOrderPreview.id) }}</strong>
              <p class="admin-copy" style="margin:10px 0 0;">
                {{ selectedOrderPreview.customer?.fullName || 'Sin cliente' }} / Estado {{ selectedOrderPreview.status }} /
                {{ selectedOrderPreview.items.length }} items cargados en formulario
              </p>
            </div>

            <div class="admin-grid" style="gap:14px;">
              <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;">
                <strong>Items de venta</strong>
                <button class="admin-button admin-button--secondary" type="button" (click)="addSaleItemDraft()">
                  Agregar item
                </button>
              </div>

              <article
                class="admin-panel"
                style="background:var(--admin-surface-alt);"
                *ngFor="let item of saleForm.items; let index = index"
              >
                <div class="admin-form-grid admin-form-grid--2">
                  <label class="admin-field admin-field--full">
                    <span>SKU</span>
                    <select
                      [(ngModel)]="item.skuId"
                      [name]="'saleSkuId' + index"
                      (ngModelChange)="onSaleItemSkuChange(index)"
                    >
                      <option [ngValue]="null">Selecciona un SKU</option>
                      <option *ngFor="let sku of skuOptions" [ngValue]="sku.id">
                        {{ sku.skuCode }} - {{ sku.product.name }}
                      </option>
                    </select>
                  </label>

                  <label class="admin-field">
                    <span>Cantidad</span>
                    <input [(ngModel)]="item.quantity" [name]="'saleQuantity' + index" type="number" min="1" step="1" />
                  </label>

                  <label class="admin-field">
                    <span>Precio unitario</span>
                    <input [(ngModel)]="item.unitPrice" [name]="'saleUnitPrice' + index" type="number" min="0" step="0.01" />
                  </label>

                  <label class="admin-field">
                    <span>Descuento</span>
                    <input [(ngModel)]="item.discount" [name]="'saleDiscount' + index" type="number" min="0" step="0.01" />
                  </label>

                  <div class="admin-panel" style="background:var(--admin-surface);">
                    <strong>Subtotal de linea</strong>
                    <p class="admin-copy" style="margin:10px 0 0;">
                      {{ draftLineTotal(item) | currency: 'USD' }}
                    </p>
                  </div>
                </div>

                <div style="display:flex;justify-content:flex-end;margin-top:14px;">
                  <button
                    class="admin-button admin-button--secondary"
                    type="button"
                    [disabled]="saleForm.items.length <= 1"
                    (click)="removeSaleItemDraft(index)"
                  >
                    Quitar item
                  </button>
                </div>
              </article>
            </div>

            <div class="admin-grid admin-grid-3">
              <article class="admin-panel" style="background:var(--admin-surface-alt);">
                <strong>Total items</strong>
                <p class="admin-copy" style="margin:10px 0 0;">{{ draftItemsTotal() | currency: 'USD' }}</p>
              </article>
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
              <button
                class="admin-button admin-button--primary"
                type="submit"
                [disabled]="savingSale || skuOptions.length === 0"
              >
                {{ savingSale ? 'Guardando...' : 'Registrar venta' }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetSaleForm()">
                Limpiar
              </button>
            </div>
          </form>

          <p class="admin-copy" style="margin-top:16px;" *ngIf="skuOptions.length === 0">
            Necesitas SKUs activos para registrar ventas desde esta pantalla.
          </p>
        </article>

        <ng-template #readOnlySaleForm>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">Modo consulta</h2>
            <p class="admin-copy" style="margin:0;">
              Solo ADMIN y VENDEDOR pueden registrar ventas manuales.
            </p>
          </article>
        </ng-template>

        <form class="admin-panel admin-grid admin-grid-4" (ngSubmit)="applyFilters()">
          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Estado</span>
            <select
              [(ngModel)]="selectedStatus"
              name="selectedStatus"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            >
              <option [ngValue]="null">Todos</option>
              <option *ngFor="let status of statuses" [ngValue]="status">{{ saleStatusLabel(status) }}</option>
            </select>
          </label>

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

          <div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;">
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
            <strong>{{ total }} ventas encontradas</strong>
            <span class="admin-badge">Pagina {{ page }} de {{ totalPages }}</span>
          </div>

          <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Venta</th>
                <th>Cliente</th>
                <th>Pedido</th>
                <th>Estado</th>
                <th>Total items</th>
                <th>Total cobrado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let sale of items">
                <td>
                  <strong>#{{ sale.id }}</strong>
                  <div class="admin-copy">{{ sale.createdAt | date: 'short' }}</div>
                </td>
                <td>{{ sale.customer?.fullName || 'Consumidor final' }}</td>
                <td>{{ sale.order ? ('Pedido #' + sale.order.id + ' / ' + sale.order.channel) : 'Sin pedido asociado' }}</td>
                <td>{{ saleStatusLabel(sale.status) }}</td>
                <td>{{ itemsTotal(sale) | currency: 'USD' }}</td>
                <td>{{ paidTotal(sale) | currency: 'USD' }}</td>
                <td>
                  <a class="admin-button admin-button--secondary" [routerLink]="['/ventas', sale.id]">
                    Abrir
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
          </div>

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
              {{ loading ? 'Cargando ventas...' : 'No hay ventas para esos filtros.' }}
            </h2>
            <p class="admin-copy">Ajusta fechas o estado para revisar la operacion comercial.</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Administra la bandeja de ventas y su alta manual partiendo de un estado de carga estable para
 * que el primer render espere la respuesta del backend antes de evaluar tablas y vacios.
 */
export class AdminSalesPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly saleFormFacade = inject(AdminSaleFormFacade);

  protected readonly session = inject(AdminSessionService);
  protected readonly statuses: AdminSaleStatus[] = ['ABIERTA', 'CERRADA'];

  protected items: AdminSaleListItem[] = [];
  protected customerOptions: AdminCustomer[] = [];
  protected orderOptions: AdminOrderListItem[] = [];
  protected skuOptions: AdminSku[] = [];
  protected selectedOrderPreview: AdminOrderDetail | null = null;
  protected saleForm: SaleFormState = this.saleFormFacade.createEmptyForm();
  protected selectedStatus: AdminSaleStatus | null = null;
  protected from = '';
  protected to = '';
  protected loading = true;
  protected savingSale = false;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;
  protected page = 1;
  protected totalPages = 1;
  protected total = 0;
  protected saleRequestKey: string | null = null;

  /**
   * Carga la bandeja de ventas y los datasets del formulario al mismo tiempo para que una opcion
   * secundaria lenta no retrase la visibilidad del estado comercial.
   */
  async ngOnInit(): Promise<void> {
    await Promise.allSettled([this.loadFormOptions(), this.load()]);
  }

  protected canCreateSales(): boolean {
    return this.session.hasAnyRole(['ADMIN', 'VENDEDOR']);
  }

  protected saleStatusLabel(status: AdminSaleStatus): string {
    return formatAdminSaleStatus(status);
  }

  protected itemsTotal(sale: AdminSaleListItem): number {
    return sale.items.reduce(
      (total, item) => total + parseMoney(item.unitPrice) * item.quantity - parseMoney(item.discount),
      0
    );
  }

  protected paidTotal(sale: AdminSaleListItem): number {
    return sale.payments.reduce((total, payment) => total + parseMoney(payment.amount), 0);
  }

  protected draftLineTotal(item: SaleItemDraft): number {
    return this.saleFormFacade.lineTotal(item);
  }

  protected draftItemsTotal(): number {
    return this.saleFormFacade.itemsTotal(this.saleForm.items);
  }

  protected addSaleItemDraft(): void {
    this.saleForm.items = [...this.saleForm.items, this.saleFormFacade.createEmptyItem()];
  }

  protected removeSaleItemDraft(index: number): void {
    this.saleForm.items = this.saleForm.items.filter((_, currentIndex) => currentIndex !== index);
  }

  protected resetSaleForm(): void {
    this.saleForm = this.saleFormFacade.createEmptyForm();
    this.selectedOrderPreview = null;
    this.saleRequestKey = null;
  }

  protected async onOrderSelectionChange(orderId: number | null): Promise<void> {
    this.selectedOrderPreview = null;

    if (!orderId) {
      return;
    }

    try {
      const order = await firstValueFrom(this.api.getOrder(orderId));
      this.selectedOrderPreview = order;

      if (!this.saleForm.customerId && order.customerId) {
        this.saleForm.customerId = order.customerId;
      }

      this.saleForm.items = this.saleFormFacade.buildItemsFromOrder(order, this.skuOptions);

      this.actionMessage = `Items del pedido #${order.id} cargados en el formulario.`;
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo leer el pedido seleccionado.');
    }
  }

  protected onSaleItemSkuChange(index: number): void {
    const item = this.saleForm.items[index];
    if (!item || !item.skuId || item.unitPrice !== null) {
      return;
    }

    const sku = this.skuOptions.find((candidate) => candidate.id === item.skuId);
    if (!sku || sku.referencePrice === null) {
      return;
    }

    item.unitPrice = Number(sku.referencePrice);
  }

  protected async saveSale(): Promise<void> {
    const submission = this.saleFormFacade.buildSubmission(this.saleForm);
    if (!submission.ok) {
      this.actionMessage = submission.message;
      return;
    }

    this.savingSale = true;
    this.actionMessage = null;
    this.saleRequestKey ??= buildAdminIdempotencyKey('sale-create');

    try {
      const sale = await firstValueFrom(
        this.api.createSale(submission.payload, {
          idempotencyKey: this.saleRequestKey
        })
      );

      this.actionMessage = `Venta #${sale.id} registrada correctamente.`;
      this.resetSaleForm();
      await this.reloadOrderOptions();
      this.page = 1;
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo registrar la venta.');
    } finally {
      this.savingSale = false;
    }
  }

  protected async applyFilters(): Promise<void> {
    this.page = 1;
    await this.load();
  }

  protected async resetFilters(): Promise<void> {
    this.selectedStatus = null;
    this.from = '';
    this.to = '';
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
        this.api.listSales({
          status: this.selectedStatus,
          from: this.from || undefined,
          to: this.to || undefined,
          page: this.page,
          size: 10,
          sort: 'updatedAt',
          order: 'desc'
        })
      );
      this.items = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
      this.total = response.total;
    } catch (error) {
      this.items = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudieron cargar las ventas.');
    } finally {
      this.loading = false;
    }
  }

  /**
   * Recupera clientes, SKUs y pedidos candidatos dentro del limite aceptado por la API para que
   * el formulario no falle por validacion antes de que la vista principal pueda poblarse.
   */
  private async loadFormOptions(): Promise<void> {
    try {
      const [customers, skus, orders] = await Promise.all([
        firstValueFrom(
          this.api.listCustomers({
            page: 1,
            size: 100,
            sort: 'fullName',
            order: 'asc'
          })
        ),
        firstValueFrom(
          this.api.listSkus({
            active: true,
            page: 1,
            size: 100,
            sort: 'skuCode',
            order: 'asc'
          })
        ),
        firstValueFrom(
          this.api.listOrders({
            page: 1,
            size: 100,
            sort: 'updatedAt',
            order: 'desc'
          })
        )
      ]);

      this.customerOptions = customers.items.filter((item) => item.active);
      this.skuOptions = skus.items;
      this.orderOptions = orders.items.filter((item) => !item.sale && item.status !== 'CANCELADO');
    } catch {
      this.customerOptions = [];
      this.skuOptions = [];
      this.orderOptions = [];
    }
  }

  /**
   * Refresca la lista de pedidos elegibles manteniendo el mismo limite seguro usado por la carga
   * inicial para no reintroducir errores de validacion en segundo plano.
   */
  private async reloadOrderOptions(): Promise<void> {
    try {
      const orders = await firstValueFrom(
        this.api.listOrders({
          page: 1,
          size: 100,
          sort: 'updatedAt',
          order: 'desc'
        })
      );
      this.orderOptions = orders.items.filter((item) => !item.sale && item.status !== 'CANCELADO');
    } catch {
      this.orderOptions = [];
    }
  }

}
