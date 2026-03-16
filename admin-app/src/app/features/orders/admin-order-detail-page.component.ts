import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import {
  AdminCustomer,
  AdminOrderChannel,
  AdminOrderDetail,
  AdminOrderItemDetail,
  AdminOrderStatus,
  AdminShippingStatus,
  AdminShippingType,
  AdminSku
} from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import {
  formatAdminOrderChannel,
  formatAdminOrderStatus,
  formatAdminShippingStatus,
  formatAdminShippingType,
  parseMoney
} from '../../shared/utils/admin-format.utils';
import {
  AdminOrderDetailFacade,
  NewOrderItemState,
  OrderGeneralFormState,
  OrderItemEditorState,
  OrderShippingFormState,
} from './admin-order-detail.facade';
import { AdminOrderDetailFlowFacade } from './admin-order-detail-flow.facade';

@Component({
  selector: 'app-admin-order-detail-page',
  imports: [CommonModule, CurrencyPipe, DatePipe, FormsModule, RouterLink],
  styles: `
    .admin-form-grid {
      display: grid;
      gap: 16px;
    }

    .admin-form-grid--2 {
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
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
      <div class="admin-grid" *ngIf="loading">
        <article class="admin-panel">
          <h1 class="admin-title">Cargando pedido...</h1>
          <p class="admin-copy">Estamos reuniendo la informacion del pedido.</p>
        </article>
      </div>

      <div class="admin-grid" *ngIf="!loading && errorMessage">
        <article class="admin-panel" style="border-color: rgba(220, 38, 38, 0.22);">
          <h1 class="admin-title">No se pudo abrir el pedido</h1>
          <p class="admin-copy">{{ errorMessage }}</p>
          <div style="margin-top:18px;">
            <a class="admin-button admin-button--secondary" routerLink="/pedidos">Volver</a>
          </div>
        </article>
      </div>

      <div class="admin-grid admin-grid-2" *ngIf="!loading && order">
        <article class="admin-panel">
          <span class="admin-badge">{{ headerLabel() }}</span>
          <h1 class="admin-title" style="margin-top:18px;">
            {{ order.publicCode || ('Pedido #' + order.id) }}
          </h1>
          <p class="admin-copy">
            Estado actual: {{ orderStatusLabel(order.status) }} / Actualizado {{ order.updatedAt | date: 'medium' }}
          </p>

          <div class="admin-grid admin-grid-2" style="margin-top:20px;">
            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Cliente</strong>
              <p class="admin-copy" style="margin-top:10px;">
                {{ order.customer?.fullName || 'Cliente no asociado' }}<br />
                {{ order.customer?.email || 'Sin correo' }}<br />
                {{ order.customer?.phone || 'Sin telefono' }}
              </p>
            </div>

            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Shipping</strong>
              <p class="admin-copy" style="margin-top:10px;" *ngIf="order.shipping; else noShipping">
                {{ shippingTypeLabel() }} / {{ shippingStatusLabel() }}<br />
                {{ order.shipping.address || 'Sin direccion' }}<br />
                {{ order.shipping.reference || 'Sin referencia' }}<br />
                {{ order.shipping.contact || order.shipping.contactEmail || 'Sin contacto' }}
              </p>
              <ng-template #noShipping>
                <p class="admin-copy" style="margin-top:10px;">El pedido aun no tiene shipping asociado.</p>
              </ng-template>
            </div>
          </div>

          <div class="admin-grid admin-grid-2" style="margin-top:20px;">
            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Notas</strong>
              <p class="admin-copy" style="margin-top:10px;">{{ order.notes || 'Sin notas operativas.' }}</p>
            </div>

            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Hitos</strong>
              <p class="admin-copy" style="margin-top:10px;">
                Checkout: {{ order.checkoutPlacedAt ? (order.checkoutPlacedAt | date: 'short') : 'Sin dato' }}<br />
                Confirmado: {{ order.confirmedAt ? (order.confirmedAt | date: 'short') : 'Sin dato' }}<br />
                Enviado: {{ order.shippedAt ? (order.shippedAt | date: 'short') : 'Sin dato' }}<br />
                Entregado: {{ order.deliveredAt ? (order.deliveredAt | date: 'short') : 'Sin dato' }}
              </p>
            </div>
          </div>
        </article>

        <aside class="admin-grid" style="align-content:start;">
          <article class="admin-panel" *ngIf="isDraftEditable(); else readOnlyDraft">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Editar borrador</h2>

            <form class="admin-form-grid" (ngSubmit)="saveGeneralData()">
              <div class="admin-form-grid admin-form-grid--2">
                <label class="admin-field">
                  <span>Cliente</span>
                  <select [(ngModel)]="generalForm.customerId" name="generalCustomerId">
                    <option [ngValue]="null">Consumidor final / sin cliente</option>
                    <option *ngFor="let customer of customerOptions" [ngValue]="customer.id">
                      {{ customer.fullName }}
                    </option>
                  </select>
                </label>

                <label class="admin-field">
                  <span>Canal</span>
                  <select [(ngModel)]="generalForm.channel" name="generalChannel">
                    <option *ngFor="let channel of editableChannels()" [ngValue]="channel">
                      {{ orderChannelLabel(channel) }}
                    </option>
                  </select>
                </label>

                <label class="admin-field admin-field--full">
                  <span>Notas</span>
                  <textarea
                    [(ngModel)]="generalForm.notes"
                    name="generalNotes"
                    placeholder="Referencia comercial, comentarios del cliente o instrucciones"
                  ></textarea>
                </label>
              </div>

              <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
                <button class="admin-button admin-button--primary" type="submit" [disabled]="savingGeneral">
                  {{ savingGeneral ? 'Guardando...' : 'Guardar datos generales' }}
                </button>
                <button class="admin-button admin-button--secondary" type="button" (click)="resetGeneralForm()">
                  Revertir cambios
                </button>
              </div>
            </form>
          </article>

          <ng-template #readOnlyDraft>
            <article class="admin-panel">
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">Edicion bloqueada</h2>
              <p class="admin-copy" style="margin:0;">
                Solo los pedidos en BORRADOR permiten editar cliente, notas e items.
              </p>
            </article>
          </ng-template>

          <article class="admin-panel">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Cambiar estado</h2>
            <label style="display:block;margin-bottom:14px;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Nuevo estado</span>
              <select
                [(ngModel)]="nextStatus"
                name="nextStatus"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
              >
                <option *ngFor="let status of availableStatuses()" [ngValue]="status">{{ orderStatusLabel(status) }}</option>
              </select>
            </label>

            <label style="display:block;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Razon</span>
              <textarea
                [(ngModel)]="reason"
                name="reason"
                rows="4"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;resize:vertical;"
              ></textarea>
            </label>

            <div *ngIf="actionMessage" class="admin-alert admin-alert--info" role="status" aria-live="polite" style="margin-top:12px;">
              {{ actionMessage }}
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px;">
              <button
                class="admin-button admin-button--primary"
                type="button"
                [disabled]="savingStatus || !canChangeStatus()"
                (click)="saveStatus()"
              >
                {{ savingStatus ? 'Guardando...' : 'Guardar estado' }}
              </button>
              <a class="admin-button admin-button--secondary" routerLink="/pedidos">Volver</a>
            </div>
          </article>

          <article class="admin-panel" *ngIf="canManageShipping(); else shippingReadOnly">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">
              {{ order.shipping ? 'Actualizar shipping' : 'Crear shipping' }}
            </h2>

            <div class="admin-form-grid">
              <div class="admin-form-grid admin-form-grid--2">
                <label class="admin-field">
                  <span>Tipo</span>
                  <select [(ngModel)]="shippingForm.type" name="shippingType">
                    <option [ngValue]="'ENVIO'">Envio</option>
                    <option [ngValue]="'RETIRO'">Retiro</option>
                  </select>
                </label>

                <label class="admin-field" *ngIf="order.shipping">
                  <span>Estado de shipping</span>
                  <select [(ngModel)]="shippingForm.status" name="shippingStatus">
                    <option *ngFor="let status of availableShippingStatuses()" [ngValue]="status">
                      {{ formatAdminShippingStatus(status) }}
                    </option>
                  </select>
                </label>

                <label class="admin-field admin-field--full">
                  <span>Direccion</span>
                  <textarea
                    [(ngModel)]="shippingForm.address"
                    name="shippingAddress"
                    placeholder="Direccion de entrega. Obligatoria si el tipo es ENVIO."
                  ></textarea>
                </label>

                <label class="admin-field">
                  <span>Referencia</span>
                  <input
                    [(ngModel)]="shippingForm.reference"
                    name="shippingReference"
                    placeholder="Casa esquinera, oficina, local..."
                  />
                </label>

                <label class="admin-field">
                  <span>Contacto</span>
                  <input
                    [(ngModel)]="shippingForm.contact"
                    name="shippingContact"
                    placeholder="Telefono o nombre de contacto"
                  />
                </label>
              </div>

              <p class="admin-copy" style="margin:0;">
                {{ shippingForm.type === 'ENVIO'
                  ? 'ENVIO exige direccion y contacto.'
                  : 'RETIRO no exige direccion. Puedes dejar referencia o contacto si aporta operativamente.' }}
              </p>

              <div
                *ngIf="shippingMessage"
                class="admin-copy"
                [style.color]="shippingMessageTone === 'success' ? 'var(--admin-brand)' : 'var(--admin-danger)'"
              >
                {{ shippingMessage }}
              </div>

              <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
                <button class="admin-button admin-button--primary" type="button" [disabled]="savingShipping" (click)="saveShipping()">
                  {{ savingShipping ? 'Guardando...' : (order.shipping ? 'Actualizar shipping' : 'Crear shipping') }}
                </button>
                <button class="admin-button admin-button--secondary" type="button" (click)="resetShippingForm()">
                  Revertir
                </button>
              </div>
            </div>
          </article>

          <ng-template #shippingReadOnly>
            <article class="admin-panel">
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">Shipping bloqueado</h2>
              <p class="admin-copy" style="margin:0;">
                El shipping no se gestiona cuando el pedido ya fue entregado o cancelado.
              </p>
            </article>
          </ng-template>
        </aside>

        <article class="admin-panel" *ngIf="isDraftEditable()">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">Agregar item</h2>
              <p class="admin-copy" style="margin:0;">Solo disponible mientras el pedido siga en BORRADOR.</p>
            </div>
            <span class="admin-badge">Edicion activa</span>
          </div>

          <form class="admin-form-grid admin-form-grid--2" style="margin-top:18px;" (ngSubmit)="addItem()">
            <label class="admin-field admin-field--full">
              <span>SKU</span>
              <select [(ngModel)]="newItemForm.skuId" name="newItemSkuId">
                <option [ngValue]="null">Selecciona un SKU</option>
                <option *ngFor="let sku of skuOptions" [ngValue]="sku.id">
                  {{ sku.skuCode }} - {{ sku.product.name }}
                </option>
              </select>
            </label>

            <label class="admin-field">
              <span>Cantidad</span>
              <input [(ngModel)]="newItemForm.quantity" name="newItemQuantity" type="number" min="1" step="1" />
            </label>

            <label class="admin-field">
              <span>Precio estimado</span>
              <input
                [(ngModel)]="newItemForm.estimatedPrice"
                name="newItemEstimatedPrice"
                type="number"
                min="0"
                step="0.01"
              />
            </label>

            <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
              <button class="admin-button admin-button--primary" type="submit" [disabled]="savingItems || skuOptions.length === 0">
                {{ savingItems ? 'Guardando...' : 'Agregar item' }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetNewItemForm()">
                Limpiar
              </button>
            </div>
          </form>
        </article>

        <article class="admin-panel">
          <h2 style="margin:0 0 14px;font-family:var(--font-display);">Items</h2>

          <div class="admin-grid" *ngIf="order.items.length > 0; else noItems">
            <article class="admin-panel" style="background: var(--admin-surface-alt);" *ngFor="let item of order.items">
              <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
                <div>
                  <strong>{{ item.sku.product.name }}</strong>
                  <p class="admin-copy" style="margin-top:10px;">
                    {{ item.sku.skuCode }} / {{ item.sku.product.category.name }}<br />
                    Cantidad actual {{ item.quantity }}
                  </p>
                </div>
                <strong>{{ money(item.estimatedPrice) | currency: 'USD' }}</strong>
              </div>

              <div class="admin-form-grid admin-form-grid--2" style="margin-top:16px;" *ngIf="isDraftEditable(); else readOnlyItem">
                <label class="admin-field">
                  <span>Nueva cantidad</span>
                  <input
                    [(ngModel)]="itemEditors[item.id].quantity"
                    [name]="'itemQuantity' + item.id"
                    type="number"
                    min="1"
                    step="1"
                  />
                </label>

                <label class="admin-field">
                  <span>Precio estimado</span>
                  <input
                    [(ngModel)]="itemEditors[item.id].estimatedPrice"
                    [name]="'itemEstimatedPrice' + item.id"
                    type="number"
                    min="0"
                    step="0.01"
                  />
                </label>
              </div>

              <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:16px;" *ngIf="isDraftEditable(); else readOnlyItemActions">
                <button class="admin-button admin-button--secondary" type="button" [disabled]="savingItems" (click)="saveItem(item)">
                  Guardar item
                </button>
                <button class="admin-button admin-button--secondary" type="button" [disabled]="savingItems" (click)="removeItem(item)">
                  Quitar item
                </button>
              </div>

              <ng-template #readOnlyItem>
                <p class="admin-copy" style="margin-top:16px;">Item bloqueado porque el pedido ya no esta en BORRADOR.</p>
              </ng-template>

              <ng-template #readOnlyItemActions></ng-template>
            </article>
          </div>

          <ng-template #noItems>
            <p class="admin-copy">Este pedido aun no tiene items.</p>
          </ng-template>
        </article>
      </div>
    </section>
  `
})
/**
 * Orquesta la edicion detallada de pedidos separando la lectura principal del preload auxiliar de
 * clientes y SKUs para que el detalle no se quede en espera por datos secundarios del formulario.
 */
export class AdminOrderDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly orderDetailFacade = inject(AdminOrderDetailFacade);
  private readonly orderDetailFlowFacade = inject(AdminOrderDetailFlowFacade);

  protected order: AdminOrderDetail | null = null;
  protected customerOptions: AdminCustomer[] = [];
  protected skuOptions: AdminSku[] = [];
  protected itemEditors: Record<number, OrderItemEditorState> = {};
  protected generalForm: OrderGeneralFormState = this.orderDetailFacade.createEmptyGeneralForm();
  protected newItemForm: NewOrderItemState = this.orderDetailFacade.createEmptyNewItemForm();
  protected loading = true;
  protected savingStatus = false;
  protected savingGeneral = false;
  protected savingItems = false;
  protected savingShipping = false;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;
  protected shippingMessage: string | null = null;
  protected shippingMessageTone: 'success' | 'error' = 'error';
  protected nextStatus: AdminOrderStatus = 'BORRADOR';
  protected reason = '';
  protected shippingForm: OrderShippingFormState = this.orderDetailFacade.createEmptyShippingForm();
  protected shippingRequestKey: string | null = null;

  /**
   * Resuelve el pedido y los combos auxiliares en paralelo para priorizar la visibilidad del
   * detalle incluso cuando algun dataset secundario tarde mas en responder.
   */
  async ngOnInit(): Promise<void> {
    await Promise.allSettled([this.loadOrder(), this.loadFormOptions()]);
  }

  protected orderStatusLabel(status: AdminOrderStatus): string {
    return formatAdminOrderStatus(status);
  }

  protected orderChannelLabel(channel: AdminOrderChannel): string {
    return formatAdminOrderChannel(channel);
  }

  protected headerLabel(): string {
    if (!this.order) {
      return 'Pedido';
    }

    return `${formatAdminOrderChannel(this.order.channel)} / ${formatAdminOrderStatus(this.order.status)}`;
  }

  protected shippingTypeLabel(): string {
    return this.order?.shipping ? formatAdminShippingType(this.order.shipping.type) : 'Sin tipo';
  }

  protected shippingStatusLabel(): string {
    return this.order?.shipping ? formatAdminShippingStatus(this.order.shipping.status) : 'Sin estado';
  }

  protected readonly formatAdminShippingStatus = formatAdminShippingStatus;

  protected money(value: string | null): number {
    return parseMoney(value);
  }

  protected isDraftEditable(): boolean {
    return this.orderDetailFacade.isDraftEditable(this.order);
  }

  protected canChangeStatus(): boolean {
    return this.availableStatuses().length > 0 && this.order !== null;
  }

  protected canManageShipping(): boolean {
    return this.orderDetailFacade.canManageShipping(this.order);
  }

  protected editableChannels(): AdminOrderChannel[] {
    return this.orderDetailFacade.editableChannels(this.order);
  }

  protected availableStatuses(): AdminOrderStatus[] {
    return this.orderDetailFacade.availableStatuses(this.order);
  }

  protected availableShippingStatuses(): AdminShippingStatus[] {
    return this.orderDetailFacade.availableShippingStatuses(this.order);
  }

  protected resetGeneralForm(): void {
    this.generalForm = this.orderDetailFacade.generalFormFromOrder(this.order);
  }

  protected resetNewItemForm(): void {
    this.newItemForm = this.orderDetailFacade.createEmptyNewItemForm();
  }

  protected resetShippingForm(): void {
    this.shippingForm = this.orderDetailFacade.shippingFormFromOrder(this.order);
  }

  protected async saveGeneralData(): Promise<void> {
    if (!this.order || !this.isDraftEditable()) {
      return;
    }

    this.savingGeneral = true;
    this.actionMessage = null;

    try {
      this.order = await this.orderDetailFlowFacade.saveGeneralData(
        this.order,
        this.generalForm,
      );
      this.syncFormsFromOrder(this.order);
      this.actionMessage = 'Datos generales del pedido actualizados.';
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudieron guardar los datos del pedido.');
    } finally {
      this.savingGeneral = false;
    }
  }

  protected async saveStatus(): Promise<void> {
    if (!this.order || !this.canChangeStatus()) {
      return;
    }

    this.savingStatus = true;
    this.actionMessage = null;

    try {
      this.order = await this.orderDetailFlowFacade.saveStatus(
        this.order,
        this.nextStatus,
        this.reason,
      );
      this.syncFormsFromOrder(this.order);
      this.reason = '';
      this.nextStatus = this.orderDetailFacade.nextStatus(this.order);
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo cambiar el estado del pedido.');
    } finally {
      this.savingStatus = false;
    }
  }

  protected async saveShipping(): Promise<void> {
    if (!this.order || !this.canManageShipping()) {
      return;
    }

    this.savingShipping = true;
    this.shippingMessage = null;

    try {
      const result = await this.orderDetailFlowFacade.saveShipping(
        this.order,
        this.shippingForm,
        this.shippingRequestKey,
      );
      if (!result.ok) {
        this.shippingMessage = result.message;
        this.shippingMessageTone = 'error';
        this.shippingRequestKey = result.requestKey ?? this.shippingRequestKey;
        return;
      }

      this.order = result.order;
      this.syncFormsFromOrder(this.order);
      this.shippingRequestKey = result.requestKey ?? null;
      this.shippingMessage = 'Shipping actualizado correctamente.';
      this.shippingMessageTone = 'success';
    } catch (error) {
      this.shippingMessage = resolveAdminApiErrorMessage(error, 'No se pudo guardar el shipping.');
      this.shippingMessageTone = 'error';
    } finally {
      this.savingShipping = false;
    }
  }

  protected async addItem(): Promise<void> {
    if (!this.order || !this.isDraftEditable()) {
      return;
    }

    this.savingItems = true;
    this.actionMessage = null;

    try {
      const result = await this.orderDetailFlowFacade.addItem(
        this.order,
        this.newItemForm,
      );
      if (!result.ok) {
        this.actionMessage = result.message;
        return;
      }

      this.order = result.order;
      this.syncFormsFromOrder(this.order);
      this.resetNewItemForm();
      this.actionMessage = 'Item agregado al pedido.';
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo agregar el item.');
    } finally {
      this.savingItems = false;
    }
  }

  protected async saveItem(item: AdminOrderItemDetail): Promise<void> {
    if (!this.order || !this.isDraftEditable()) {
      return;
    }

    this.savingItems = true;
    this.actionMessage = null;

    try {
      const result = await this.orderDetailFlowFacade.saveItem(
        this.order,
        item,
        this.itemEditors[item.id],
      );
      if (!result.ok) {
        this.actionMessage = result.message;
        return;
      }

      this.order = result.order;
      this.syncFormsFromOrder(this.order);
      this.actionMessage = 'Item actualizado correctamente.';
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo actualizar el item.');
    } finally {
      this.savingItems = false;
    }
  }

  protected async removeItem(item: AdminOrderItemDetail): Promise<void> {
    if (!this.order || !this.isDraftEditable()) {
      return;
    }

    this.savingItems = true;
    this.actionMessage = null;

    try {
      this.order = await this.orderDetailFlowFacade.removeItem(this.order, item);
      this.syncFormsFromOrder(this.order);
      this.actionMessage = 'Item eliminado del pedido.';
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo eliminar el item.');
    } finally {
      this.savingItems = false;
    }
  }

  private async loadOrder(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const id = Number(this.route.snapshot.paramMap.get('id'));
      if (!Number.isFinite(id) || id <= 0) {
        throw new Error('El id del pedido no es valido.');
      }

      this.order = await this.orderDetailFlowFacade.loadOrder(id);
      this.syncFormsFromOrder(this.order);
    } catch (error) {
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar el pedido.');
    } finally {
      this.loading = false;
    }
  }

  /**
   * Precarga clientes y SKUs con el maximo soportado por la API para que los formularios de edicion
   * del detalle no fallen por validacion de pagina cuando el pedido si logro abrirse.
   */
  private async loadFormOptions(): Promise<void> {
    try {
      const { customerOptions, skuOptions } =
        await this.orderDetailFlowFacade.loadFormOptions();
      this.customerOptions = customerOptions;
      this.skuOptions = skuOptions;
    } catch {
      this.customerOptions = [];
      this.skuOptions = [];
    }
  }

  private syncFormsFromOrder(order: AdminOrderDetail): void {
    this.generalForm = this.orderDetailFacade.generalFormFromOrder(order);
    this.itemEditors = this.orderDetailFacade.itemEditorsFromOrder(order);
    this.nextStatus = this.orderDetailFacade.nextStatus(order);
    this.shippingForm = this.orderDetailFacade.shippingFormFromOrder(order);
  }
}
