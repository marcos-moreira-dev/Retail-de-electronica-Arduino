import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import {
  AdminCustomer,
  AdminOrderChannel,
  AdminOrderListItem,
  AdminOrderStatus,
  AdminSku
} from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminSessionService } from '../../core/auth/admin-session.service';
import { buildAdminIdempotencyKey } from '../../shared/utils/admin-idempotency.util';
import {
  formatAdminOrderChannel,
  formatAdminOrderStatus,
  formatAdminShippingStatus
} from '../../shared/utils/admin-format.utils';
import {
  AdminOrderFormFacade,
  ManualOrderChannel,
  OrderFormState
} from './admin-order-form.facade';

@Component({
  selector: 'app-admin-orders-page',
  imports: [CommonModule, DatePipe, FormsModule, RouterLink],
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
          <h1 class="admin-title">Pedidos</h1>
          <p class="admin-copy">
            Listado real de pedidos administrativos con foco en atencion de ordenes WEB y manuales.
          </p>
        </div>

        <article class="admin-panel" *ngIf="canCreateOrders(); else readOnlyOrderForm">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">Crear pedido manual</h2>
              <p class="admin-copy" style="margin:0;">
                Registra pedidos por WhatsApp o mostrador con cliente opcional y multiples lineas.
              </p>
            </div>
            <span class="admin-badge">Estado inicial BORRADOR</span>
          </div>

          <form class="admin-form-grid" style="margin-top:18px;" (ngSubmit)="saveOrder()">
            <div class="admin-form-grid admin-form-grid--2">
              <label class="admin-field">
                <span>Cliente</span>
                <select [(ngModel)]="orderForm.customerId" name="orderCustomerId">
                  <option [ngValue]="null">Consumidor final / sin cliente</option>
                  <option *ngFor="let customer of customerOptions" [ngValue]="customer.id">
                    {{ customer.fullName }}
                  </option>
                </select>
              </label>

              <label class="admin-field">
                <span>Canal</span>
                <select [(ngModel)]="orderForm.channel" name="orderChannel">
                  <option *ngFor="let channel of manualChannels" [ngValue]="channel">
                    {{ orderChannelLabel(channel) }}
                  </option>
                </select>
              </label>

              <label class="admin-field admin-field--full">
                <span>Notas</span>
                <textarea
                  [(ngModel)]="orderForm.notes"
                  name="orderNotes"
                  placeholder="Contexto comercial, referencia del cliente o condicion de entrega"
                ></textarea>
              </label>
            </div>

            <div class="admin-grid" style="gap:14px;">
              <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;">
                <strong>Items del pedido</strong>
                <button class="admin-button admin-button--secondary" type="button" (click)="addOrderItemDraft()">
                  Agregar item
                </button>
              </div>

              <article
                class="admin-panel"
                style="background:var(--admin-surface-alt);"
                *ngFor="let item of orderForm.items; let index = index"
              >
                <div class="admin-form-grid admin-form-grid--2">
                  <label class="admin-field admin-field--full">
                    <span>SKU</span>
                    <select [(ngModel)]="item.skuId" [name]="'orderSkuId' + index">
                      <option [ngValue]="null">Selecciona un SKU</option>
                      <option *ngFor="let sku of skuOptions" [ngValue]="sku.id">
                        {{ sku.skuCode }} - {{ sku.product.name }}
                      </option>
                    </select>
                  </label>

                  <label class="admin-field">
                    <span>Cantidad</span>
                    <input [(ngModel)]="item.quantity" [name]="'orderQuantity' + index" type="number" min="1" step="1" />
                  </label>

                  <label class="admin-field">
                    <span>Precio estimado</span>
                    <input
                      [(ngModel)]="item.estimatedPrice"
                      [name]="'orderEstimatedPrice' + index"
                      type="number"
                      min="0"
                      step="0.01"
                    />
                  </label>
                </div>

                <div style="display:flex;justify-content:flex-end;margin-top:14px;">
                  <button
                    class="admin-button admin-button--secondary"
                    type="button"
                    [disabled]="orderForm.items.length <= 1"
                    (click)="removeOrderItemDraft(index)"
                  >
                    Quitar item
                  </button>
                </div>
              </article>
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
              <button
                class="admin-button admin-button--primary"
                type="submit"
                [disabled]="savingOrder || skuOptions.length === 0"
              >
                {{ savingOrder ? 'Guardando...' : 'Crear pedido' }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetOrderForm()">
                Limpiar
              </button>
            </div>
          </form>

          <p class="admin-copy" style="margin-top:16px;" *ngIf="skuOptions.length === 0">
            Necesitas SKUs activos para crear pedidos manuales desde esta pantalla.
          </p>
        </article>

        <ng-template #readOnlyOrderForm>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">Modo consulta</h2>
            <p class="admin-copy" style="margin:0;">
              Solo ADMIN y VENDEDOR pueden crear pedidos manuales.
            </p>
          </article>
        </ng-template>

        <form class="admin-panel admin-grid admin-grid-4" (ngSubmit)="applyFilters()">
          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Buscar</span>
            <input
              [(ngModel)]="searchTerm"
              name="searchTerm"
              placeholder="publicCode, cliente, SKU, nota..."
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            />
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Estado</span>
            <select
              [(ngModel)]="selectedStatus"
              name="selectedStatus"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            >
              <option [ngValue]="null">Todos</option>
              <option *ngFor="let status of orderStatuses" [ngValue]="status">{{ orderStatusLabel(status) }}</option>
            </select>
          </label>

          <label>
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Canal</span>
            <select
              [(ngModel)]="selectedChannel"
              name="selectedChannel"
              style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
            >
              <option [ngValue]="null">Todos</option>
              <option *ngFor="let channel of orderChannels" [ngValue]="channel">{{ orderChannelLabel(channel) }}</option>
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

        <div *ngIf="errorMessage" class="admin-alert admin-alert--error" role="alert" aria-live="assertive">
          {{ errorMessage }}
        </div>

        <div *ngIf="actionMessage" class="admin-alert admin-alert--info" role="status" aria-live="polite">
          {{ actionMessage }}
        </div>

        <article class="admin-panel" *ngIf="orders.length > 0; else emptyState">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">
            <strong>{{ total }} pedidos encontrados</strong>
            <span class="admin-badge">Pagina {{ page }} de {{ totalPages }}</span>
          </div>

          <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Canal</th>
                <th>Estado</th>
                <th>Shipping</th>
                <th>Actualizado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let order of orders">
                <td>
                  <strong style="display:block;font-family:var(--font-mono);">
                    {{ order.publicCode || ('PED-' + order.id) }}
                  </strong>
                  <span class="admin-copy">#{{ order.id }}</span>
                </td>
                <td>
                  <strong>{{ order.customer?.fullName || 'Cliente no asociado' }}</strong>
                  <div class="admin-copy">{{ order.customer?.email || order.customer?.phone || 'Sin contacto' }}</div>
                </td>
                <td>{{ orderChannelLabel(order.channel) }}</td>
                <td>{{ orderStatusLabel(order.status) }}</td>
                <td>{{ shippingSummary(order) }}</td>
                <td>{{ order.updatedAt | date: 'short' }}</td>
                <td>
                  <a class="admin-button admin-button--secondary" [routerLink]="['/pedidos', order.id]">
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
              {{ loading ? 'Cargando pedidos...' : 'No hay pedidos para esos filtros.' }}
            </h2>
            <p class="admin-copy">
              Ajusta filtros o registra un pedido manual para ver resultados aqui.
            </p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Coordina la consulta y el registro de pedidos operativos arrancando en modo de carga para que
 * la UI no alterne entre estado vacio y estado real durante el primer ciclo de Angular.
 */
export class AdminOrdersPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly orderFormFacade = inject(AdminOrderFormFacade);

  protected readonly session = inject(AdminSessionService);
  protected readonly orderStatuses: AdminOrderStatus[] = [
    'BORRADOR',
    'CONFIRMADO',
    'EMPACADO',
    'ENVIADO',
    'ENTREGADO',
    'CANCELADO'
  ];
  protected readonly orderChannels: AdminOrderChannel[] = ['WEB', 'WHATSAPP', 'MOSTRADOR'];
  protected readonly manualChannels: ManualOrderChannel[] = ['WHATSAPP', 'MOSTRADOR'];

  protected orders: AdminOrderListItem[] = [];
  protected customerOptions: AdminCustomer[] = [];
  protected skuOptions: AdminSku[] = [];
  protected orderForm: OrderFormState = this.orderFormFacade.createEmptyForm();
  protected searchTerm = '';
  protected selectedStatus: AdminOrderStatus | null = null;
  protected selectedChannel: AdminOrderChannel | null = null;
  protected loading = true;
  protected savingOrder = false;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;
  protected page = 1;
  protected totalPages = 1;
  protected total = 0;
  protected orderRequestKey: string | null = null;

  /**
   * Ejecuta el preload del formulario junto con la bandeja de pedidos para que clientes o SKUs
   * auxiliares no impidan que la operacion vea pedidos reales al entrar al modulo.
   */
  async ngOnInit(): Promise<void> {
    await Promise.allSettled([this.loadFormOptions(), this.loadOrders()]);
  }

  protected canCreateOrders(): boolean {
    return this.session.hasAnyRole(['ADMIN', 'VENDEDOR']);
  }

  protected async applyFilters(): Promise<void> {
    this.page = 1;
    await this.loadOrders();
  }

  protected async resetFilters(): Promise<void> {
    this.searchTerm = '';
    this.selectedStatus = null;
    this.selectedChannel = null;
    this.page = 1;
    await this.loadOrders();
  }

  protected async goToPage(page: number): Promise<void> {
    this.page = page;
    await this.loadOrders();
  }

  protected orderStatusLabel(status: AdminOrderStatus): string {
    return formatAdminOrderStatus(status);
  }

  protected orderChannelLabel(channel: AdminOrderChannel): string {
    return formatAdminOrderChannel(channel);
  }

  protected shippingSummary(order: AdminOrderListItem): string {
    if (!order.shipping) {
      return 'Sin shipping';
    }

    return `${order.shipping.type} / ${formatAdminShippingStatus(order.shipping.status)}`;
  }

  protected addOrderItemDraft(): void {
    this.orderForm.items = [...this.orderForm.items, this.orderFormFacade.createEmptyItem()];
  }

  protected removeOrderItemDraft(index: number): void {
    this.orderForm.items = this.orderForm.items.filter((_, currentIndex) => currentIndex !== index);
  }

  protected resetOrderForm(): void {
    this.orderForm = this.orderFormFacade.createEmptyForm();
    this.orderRequestKey = null;
  }

  protected async saveOrder(): Promise<void> {
    const submission = this.orderFormFacade.buildSubmission(this.orderForm);
    if (!submission.ok) {
      this.actionMessage = submission.message;
      return;
    }

    this.savingOrder = true;
    this.actionMessage = null;
    this.orderRequestKey ??= buildAdminIdempotencyKey('order-create');

    try {
      const order = await firstValueFrom(
        this.api.createOrder(submission.payload, {
          idempotencyKey: this.orderRequestKey
        })
      );

      this.actionMessage = `Pedido #${order.id} creado correctamente en BORRADOR.`;
      this.resetOrderForm();
      this.page = 1;
      await this.loadOrders();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo registrar el pedido.');
    } finally {
      this.savingOrder = false;
    }
  }

  private async loadOrders(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const response = await firstValueFrom(
        this.api.listOrders({
          q: this.searchTerm.trim() || undefined,
          status: this.selectedStatus,
          channel: this.selectedChannel,
          page: this.page,
          size: 10,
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
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudieron cargar los pedidos.');
    } finally {
      this.loading = false;
    }
  }

  /**
   * Solicita solo el maximo permitido por la API al precargar clientes y SKUs del formulario,
   * evitando validaciones fallidas por tamanos de pagina demasiado grandes.
   */
  private async loadFormOptions(): Promise<void> {
    try {
      const [customers, skus] = await Promise.all([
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
        )
      ]);

      this.customerOptions = customers.items.filter((item) => item.active);
      this.skuOptions = skus.items;
    } catch {
      this.customerOptions = [];
      this.skuOptions = [];
    }
  }
}
