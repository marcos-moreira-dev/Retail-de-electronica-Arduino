import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import {
  AdminPaymentMethod,
  AdminReturnCondition,
  AdminReturnReasonCode,
  AdminSaleDetail,
  AdminSaleReturnListItem,
  AdminSaleStatus
} from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import {
  formatAdminMovementType,
  formatAdminPaymentMethod,
  formatAdminReturnCondition,
  formatAdminReturnReasonCode,
  formatAdminSaleStatus
} from '../../shared/utils/admin-format.utils';
import {
  AdminSaleDetailFacade,
  SaleReturnDraftLine,
} from './admin-sale-detail.facade';
import { AdminSaleDetailFlowFacade } from './admin-sale-detail-flow.facade';

@Component({
  selector: 'app-admin-sale-detail-page',
  imports: [CommonModule, CurrencyPipe, DatePipe, FormsModule, RouterLink],
  template: `
    <section class="admin-page">
      <div class="admin-grid" *ngIf="loading">
        <article class="admin-panel">
          <h1 class="admin-title">Cargando venta...</h1>
          <p class="admin-copy">Estamos reuniendo la informacion de la venta.</p>
        </article>
      </div>

      <div class="admin-grid" *ngIf="!loading && errorMessage">
        <article class="admin-panel" style="border-color: rgba(220, 38, 38, 0.22);">
          <h1 class="admin-title">No se pudo abrir la venta</h1>
          <p class="admin-copy">{{ errorMessage }}</p>
          <div style="margin-top:18px;">
            <a class="admin-button admin-button--secondary" routerLink="/ventas">Volver</a>
          </div>
        </article>
      </div>

      <div class="admin-grid admin-grid-2" *ngIf="!loading && sale">
        <article class="admin-panel">
          <span class="admin-badge">{{ saleStatusLabel(sale.status) }}</span>
          <h1 class="admin-title" style="margin-top:18px;">Venta #{{ sale.id }}</h1>
          <p class="admin-copy">
            Creada {{ sale.createdAt | date: 'medium' }} / Actualizada {{ sale.updatedAt | date: 'medium' }}
          </p>

          <div class="admin-grid admin-grid-2" style="margin-top:20px;">
            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Cliente</strong>
              <p class="admin-copy" style="margin-top:10px;">
                {{ sale.customer?.fullName || 'Consumidor final' }}<br />
                {{ sale.customer?.email || 'Sin correo' }}<br />
                {{ sale.customer?.phone || 'Sin telefono' }}
              </p>
            </div>

            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Origen</strong>
              <p class="admin-copy" style="margin-top:10px;">
                {{ sale.order ? ('Pedido #' + sale.order.id + ' / ' + sale.order.channel) : 'Sin pedido asociado' }}<br />
                Registrada por {{ sale.createdBy.name }}<br />
                Usuario {{ sale.createdBy.username }} / {{ sale.createdBy.role.name }}
              </p>
            </div>
          </div>

          <div class="admin-grid admin-grid-3" style="margin-top:20px;">
            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Total items</strong>
              <p class="admin-copy" style="margin-top:10px;">{{ itemsTotal() | currency: 'USD' }}</p>
            </div>

            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Total cobrado</strong>
              <p class="admin-copy" style="margin-top:10px;">{{ paidTotal() | currency: 'USD' }}</p>
            </div>

            <div class="admin-panel" style="background: var(--admin-surface-alt);">
              <strong>Saldo</strong>
              <p class="admin-copy" style="margin-top:10px;">{{ balance() | currency: 'USD' }}</p>
            </div>
          </div>

          <div class="admin-panel" style="background: var(--admin-surface-alt); margin-top:20px;">
            <strong>Notas</strong>
            <p class="admin-copy" style="margin-top:10px;">{{ sale.notes || 'Sin notas operativas.' }}</p>
          </div>
        </article>

        <aside class="admin-grid" style="align-content:start;">
          <article class="admin-panel">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Cambiar estado</h2>
            <label style="display:block;margin-bottom:14px;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Nuevo estado</span>
              <select
                [(ngModel)]="nextStatus"
                name="nextStatus"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
              >
                <option *ngFor="let status of statuses" [ngValue]="status">{{ saleStatusLabel(status) }}</option>
              </select>
            </label>

            <label style="display:block;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Razon</span>
              <textarea
                [(ngModel)]="statusReason"
                name="statusReason"
                rows="3"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;resize:vertical;"
              ></textarea>
            </label>

            <div
              *ngIf="statusMessage"
              class="admin-copy"
              style="margin-top:12px;"
              [style.color]="statusMessageTone === 'success' ? 'var(--admin-brand)' : 'var(--admin-danger)'"
            >
              {{ statusMessage }}
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px;">
              <button class="admin-button admin-button--primary" type="button" [disabled]="savingStatus" (click)="saveStatus()">
                {{ savingStatus ? 'Guardando...' : 'Guardar estado' }}
              </button>
              <a class="admin-button admin-button--secondary" routerLink="/ventas">Volver</a>
            </div>
          </article>

          <article class="admin-panel">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Registrar pago</h2>
            <label style="display:block;margin-bottom:14px;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Metodo</span>
              <select
                [(ngModel)]="paymentMethod"
                name="paymentMethod"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
              >
                <option *ngFor="let method of paymentMethods" [ngValue]="method">{{ paymentMethodLabel(method) }}</option>
              </select>
            </label>

            <label style="display:block;margin-bottom:14px;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Monto</span>
              <input
                [(ngModel)]="paymentAmount"
                name="paymentAmount"
                type="number"
                min="0"
                step="0.01"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
              />
            </label>

            <label style="display:block;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Referencia</span>
              <input
                [(ngModel)]="paymentReference"
                name="paymentReference"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
              />
            </label>

            <div
              *ngIf="paymentMessage"
              class="admin-copy"
              style="margin-top:12px;"
              [style.color]="paymentMessageTone === 'success' ? 'var(--admin-brand)' : 'var(--admin-danger)'"
            >
              {{ paymentMessage }}
            </div>

            <div style="margin-top:18px;">
              <button class="admin-button admin-button--primary" type="button" [disabled]="savingPayment" (click)="addPayment()">
                {{ savingPayment ? 'Guardando...' : 'Agregar pago' }}
              </button>
            </div>
          </article>

          <article class="admin-panel" *ngIf="canCreateReturns(); else returnsReadOnly">
            <h2 style="margin:0 0 14px;font-family:var(--font-display);">Registrar devolucion</h2>
            <p class="admin-copy" style="margin:0 0 16px;">
              Solo se permiten devoluciones sobre ventas cerradas. El formulario controla el remanente por SKU.
            </p>

            <label style="display:block;margin-bottom:14px;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Motivo estructurado</span>
              <select
                [(ngModel)]="returnReasonCode"
                name="returnReasonCode"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
              >
                <option *ngFor="let code of returnReasonCodes" [ngValue]="code">{{ returnReasonLabel(code) }}</option>
              </select>
            </label>

            <label style="display:block;margin-bottom:16px;">
              <span class="admin-copy" style="display:block;margin-bottom:8px;">Detalle</span>
              <textarea
                [(ngModel)]="returnReason"
                name="returnReason"
                rows="3"
                style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;resize:vertical;"
              ></textarea>
            </label>

            <div class="admin-grid" style="gap:12px;">
              <article class="admin-panel" style="background: var(--admin-surface-alt);" *ngFor="let item of sale.items">
                <strong>{{ item.sku.product.name }}</strong>
                <p class="admin-copy" style="margin-top:10px;">
                  {{ item.sku.skuCode }} / Vendidos {{ item.quantity }} / Restante {{ remainingReturnableQty(item.skuId) }}
                </p>

                <label style="display:block;margin-bottom:12px;">
                  <span class="admin-copy" style="display:block;margin-bottom:8px;">Cantidad a devolver</span>
                  <input
                    [(ngModel)]="returnDraft[item.skuId].quantity"
                    [name]="'returnQty' + item.id"
                    type="number"
                    min="0"
                    [max]="remainingReturnableQty(item.skuId)"
                    step="1"
                    style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
                  />
                </label>

                <label style="display:block;">
                  <span class="admin-copy" style="display:block;margin-bottom:8px;">Condicion</span>
                  <select
                    [(ngModel)]="returnDraft[item.skuId].condition"
                    [name]="'returnCondition' + item.id"
                    style="width:100%;padding:13px 15px;border:1px solid var(--admin-border);border-radius:12px;"
                  >
                    <option *ngFor="let condition of returnConditions" [ngValue]="condition">
                      {{ returnConditionLabel(condition) }}
                    </option>
                  </select>
                </label>
              </article>
            </div>

            <div
              *ngIf="returnActionMessage"
              class="admin-copy"
              style="margin-top:12px;"
              [style.color]="returnActionMessageTone === 'success' ? 'var(--admin-brand)' : 'var(--admin-danger)'"
            >
              {{ returnActionMessage }}
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px;">
              <button class="admin-button admin-button--primary" type="button" [disabled]="savingReturn" (click)="createReturn()">
                {{ savingReturn ? 'Guardando...' : 'Registrar devolucion' }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetReturnDraft()">
                Limpiar
              </button>
            </div>
          </article>

          <ng-template #returnsReadOnly>
            <article class="admin-panel">
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">Devoluciones bloqueadas</h2>
              <p class="admin-copy" style="margin:0;">
                Solo se registran devoluciones sobre ventas cerradas.
              </p>
            </article>
          </ng-template>
        </aside>

        <article class="admin-panel">
          <h2 style="margin:0 0 14px;font-family:var(--font-display);">Items</h2>
          <div class="admin-grid">
            <article class="admin-panel" style="background: var(--admin-surface-alt);" *ngFor="let item of sale.items">
              <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
                <div>
                  <strong>{{ item.sku.product.name }}</strong>
                  <p class="admin-copy" style="margin-top:10px;">
                    {{ item.sku.skuCode }} / {{ item.sku.product.category.name }}<br />
                    Cantidad {{ item.quantity }}
                  </p>
                </div>
                  <div style="text-align:right;">
                    <strong>{{ lineTotal(item.quantity, item.unitPrice, item.discount) | currency: 'USD' }}</strong>
                    <div class="admin-copy">{{ money(item.unitPrice) | currency: 'USD' }}</div>
                </div>
              </div>
            </article>
          </div>
        </article>

        <article class="admin-panel">
          <h2 style="margin:0 0 14px;font-family:var(--font-display);">Pagos</h2>
          <div class="admin-grid" *ngIf="sale.payments.length > 0; else noPayments">
            <div class="admin-panel" style="background: var(--admin-surface-alt);" *ngFor="let payment of sale.payments">
              <strong>{{ paymentMethodLabel(payment.method) }}</strong>
              <p class="admin-copy" style="margin-top:10px;">
                {{ money(payment.amount) | currency: 'USD' }}<br />
                {{ payment.reference || 'Sin referencia' }}<br />
                {{ payment.createdAt | date: 'short' }}
              </p>
            </div>
          </div>
          <ng-template #noPayments>
            <p class="admin-copy">Todavia no hay pagos registrados.</p>
          </ng-template>
        </article>

        <article class="admin-panel">
          <h2 style="margin:0 0 14px;font-family:var(--font-display);">Devoluciones registradas</h2>

          <div *ngIf="returnsLoadError" class="admin-copy" style="margin-bottom:14px;color:var(--admin-danger);">
            {{ returnsLoadError }}
          </div>

          <div class="admin-grid" *ngIf="saleReturns.length > 0; else noReturns">
            <article class="admin-panel" style="background: var(--admin-surface-alt);" *ngFor="let productReturn of saleReturns">
              <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
                <div>
                  <strong>Devolucion #{{ productReturn.id }}</strong>
                  <p class="admin-copy" style="margin-top:10px;">
                    {{ returnReasonLabel(productReturn.reasonCode) }}<br />
                    {{ productReturn.reason || 'Sin detalle adicional' }}<br />
                    {{ productReturn.createdAt | date: 'short' }} / {{ productReturn.createdBy.name }}
                  </p>
                </div>
                <span class="admin-badge">{{ productReturn.items.length }} items</span>
              </div>

              <p class="admin-copy" style="margin-top:14px;">
                {{ returnItemsSummary(productReturn) }}
              </p>

              <div style="display:flex;justify-content:flex-end;margin-top:16px;">
                <a
                  class="admin-button admin-button--secondary"
                  [routerLink]="['/ventas', sale.id, 'devoluciones', productReturn.id]"
                >
                  Ver detalle
                </a>
              </div>
            </article>
          </div>

          <ng-template #noReturns>
            <p class="admin-copy">{{ loadingReturns ? 'Cargando devoluciones...' : 'Todavia no hay devoluciones registradas.' }}</p>
          </ng-template>
        </article>

        <article class="admin-panel" *ngIf="sale.movements.length > 0">
          <h2 style="margin:0 0 14px;font-family:var(--font-display);">Movimientos de inventario</h2>
          <div class="admin-grid">
            <div class="admin-panel" style="background: var(--admin-surface-alt);" *ngFor="let movement of sale.movements">
              <strong>{{ movementTypeLabel(movement.type) }}</strong>
              <p class="admin-copy" style="margin-top:10px;">
                SKU {{ movement.skuId }} / Cantidad {{ movement.quantity }}<br />
                {{ movement.reasonCode }}<br />
                {{ movement.createdAt | date: 'short' }}
              </p>
            </div>
          </div>
        </article>
      </div>
    </section>
  `
})
/**
 * Presenta el detalle de ventas desacoplando la cabecera principal de la carga de devoluciones para
 * que la pantalla sea util apenas llega la venta aunque el historico secundario siga cargando.
 */
export class AdminSaleDetailPageComponent implements OnInit {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly saleDetailFacade = inject(AdminSaleDetailFacade);
  private readonly saleDetailFlowFacade = inject(AdminSaleDetailFlowFacade);

  protected readonly statuses: AdminSaleStatus[] = ['ABIERTA', 'CERRADA'];
  protected readonly returnReasonCodes: AdminReturnReasonCode[] = [
    'FALLA_TECNICA',
    'ERROR_DESPACHO',
    'INCOMPATIBILIDAD',
    'CAMBIO_DECISION',
    'OTRO'
  ];
  protected readonly returnConditions: AdminReturnCondition[] = [
    'NUEVO',
    'USADO',
    'DEFECTUOSO'
  ];
  protected readonly paymentMethods: AdminPaymentMethod[] = [
    'EFECTIVO',
    'TRANSFERENCIA',
    'TARJETA'
  ];

  protected sale: AdminSaleDetail | null = null;
  protected saleReturns: AdminSaleReturnListItem[] = [];
  protected loading = true;
  protected loadingReturns = false;
  protected savingStatus = false;
  protected savingPayment = false;
  protected savingReturn = false;
  protected errorMessage: string | null = null;
  protected statusMessage: string | null = null;
  protected paymentMessage: string | null = null;
  protected returnActionMessage: string | null = null;
  protected statusMessageTone: 'success' | 'error' = 'error';
  protected paymentMessageTone: 'success' | 'error' = 'error';
  protected returnActionMessageTone: 'success' | 'error' = 'error';
  protected returnsLoadError: string | null = null;
  protected nextStatus: AdminSaleStatus = 'ABIERTA';
  protected statusReason = '';
  protected paymentMethod: AdminPaymentMethod = 'EFECTIVO';
  protected paymentAmount = 0;
  protected paymentReference = '';
  protected paymentRequestKey: string | null = null;
  protected returnReasonCode: AdminReturnReasonCode = 'OTRO';
  protected returnReason = '';
  protected returnRequestKey: string | null = null;
  protected returnDraft: Record<number, SaleReturnDraftLine> = {};

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected saleStatusLabel(status: AdminSaleStatus): string {
    return formatAdminSaleStatus(status);
  }

  protected paymentMethodLabel(method: AdminPaymentMethod): string {
    return formatAdminPaymentMethod(method);
  }

  protected returnReasonLabel(reasonCode: AdminReturnReasonCode): string {
    return formatAdminReturnReasonCode(reasonCode);
  }

  protected returnConditionLabel(condition: AdminReturnCondition): string {
    return formatAdminReturnCondition(condition);
  }

  protected movementTypeLabel(type: AdminSaleDetail['movements'][number]['type']): string {
    return formatAdminMovementType(type);
  }

  protected lineTotal(quantity: number, unitPrice: string, discount: string): number {
    return this.saleDetailFacade.lineTotal(quantity, unitPrice, discount);
  }

  protected money(value: string): number {
    return this.saleDetailFacade.money(value);
  }

  protected itemsTotal(): number {
    return this.saleDetailFacade.itemsTotal(this.sale);
  }

  protected paidTotal(): number {
    return this.saleDetailFacade.paidTotal(this.sale);
  }

  protected balance(): number {
    return this.saleDetailFacade.balance(this.sale);
  }

  protected canCreateReturns(): boolean {
    return this.saleDetailFacade.canCreateReturns(this.sale);
  }

  protected returnedQty(skuId: number): number {
    return this.saleDetailFacade.returnedQty(this.saleReturns, skuId);
  }

  protected remainingReturnableQty(skuId: number): number {
    return this.saleDetailFacade.remainingReturnableQty(this.sale, this.saleReturns, skuId);
  }

  protected returnItemsSummary(productReturn: AdminSaleReturnListItem): string {
    return this.saleDetailFacade.returnItemsSummary(this.sale, productReturn);
  }

  protected async saveStatus(): Promise<void> {
    if (!this.sale) {
      return;
    }

    this.savingStatus = true;
    this.statusMessage = null;

    try {
      this.sale = await this.saleDetailFlowFacade.saveStatus(
        this.sale,
        this.nextStatus,
        this.statusReason,
      );
      this.nextStatus = this.sale.status;
      this.statusReason = '';
      this.statusMessage = 'Estado de venta actualizado correctamente.';
      this.statusMessageTone = 'success';
    } catch (error) {
      this.statusMessage = resolveAdminApiErrorMessage(error, 'No se pudo cambiar el estado de la venta.');
      this.statusMessageTone = 'error';
    } finally {
      this.savingStatus = false;
    }
  }

  protected async addPayment(): Promise<void> {
    if (!this.sale) {
      return;
    }

    this.savingPayment = true;
    this.paymentMessage = null;

    try {
      const result = await this.saleDetailFlowFacade.addPayment(
        this.sale,
        this.paymentMethod,
        this.paymentAmount,
        this.paymentReference,
        this.paymentRequestKey,
      );
      if (!result.ok) {
        this.paymentMessage = result.message;
        this.paymentMessageTone = 'error';
        this.paymentRequestKey = result.requestKey ?? this.paymentRequestKey;
        return;
      }

      this.sale = result.sale;
      this.paymentAmount = 0;
      this.paymentReference = '';
      this.paymentRequestKey = result.requestKey ?? null;
      this.paymentMessage = 'Pago registrado correctamente.';
      this.paymentMessageTone = 'success';
    } catch (error) {
      this.paymentMessage = resolveAdminApiErrorMessage(error, 'No se pudo registrar el pago.');
      this.paymentMessageTone = 'error';
    } finally {
      this.savingPayment = false;
    }
  }

  protected resetReturnDraft(): void {
    this.initializeReturnDraft();
    this.returnReasonCode = 'OTRO';
    this.returnReason = '';
    this.returnRequestKey = null;
    this.returnActionMessage = null;
    this.returnActionMessageTone = 'error';
  }

  protected async createReturn(): Promise<void> {
    if (!this.sale || !this.canCreateReturns()) {
      return;
    }

    this.savingReturn = true;
    this.returnActionMessage = null;

    try {
      const result = await this.saleDetailFlowFacade.createReturn(
        this.sale,
        this.saleReturns,
        this.returnDraft,
        this.returnReasonCode,
        this.returnReason,
        this.returnRequestKey,
      );
      if (!result.ok) {
        this.returnActionMessage = result.message;
        this.returnActionMessageTone = 'error';
        this.returnRequestKey = result.requestKey ?? this.returnRequestKey;
        return;
      }

      this.sale = result.sale;
      this.saleReturns = result.saleReturns;
      this.nextStatus = this.sale.status;
      this.returnRequestKey = result.requestKey ?? null;
      this.resetReturnDraft();
      this.returnActionMessage = 'Devolucion registrada correctamente.';
      this.returnActionMessageTone = 'success';
    } catch (error) {
      this.returnActionMessage = resolveAdminApiErrorMessage(error, 'No se pudo registrar la devolucion.');
      this.returnActionMessageTone = 'error';
    } finally {
      this.savingReturn = false;
    }
  }

  /**
   * Carga primero la venta base y libera el estado principal antes de consultar devoluciones, con
   * lo que evita que un modulo secundario mantenga la pantalla completa en modo de espera.
   */
  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = null;

    try {
      const id = Number(this.route.snapshot.paramMap.get('id'));
      if (!Number.isFinite(id) || id <= 0) {
        throw new Error('El id de la venta no es valido.');
      }

      this.sale = await this.saleDetailFlowFacade.loadSale(id);
      this.nextStatus = this.sale.status;
      this.returnDraft = this.saleDetailFacade.initializeReturnDraft(this.sale);
    } catch (error) {
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar la venta.');
    } finally {
      this.loading = false;
    }

    if (this.sale) {
      await this.loadReturns();
    }
  }

  /**
   * Refresca la grilla de devoluciones con un tick explicito al finalizar para que el historial de
   * postventa se pinte aunque la consulta termine despues de que la pantalla principal ya quedo visible.
   */
  private async loadReturns(): Promise<void> {
    if (!this.sale) {
      this.saleReturns = [];
      return;
    }

    this.loadingReturns = true;
    this.returnsLoadError = null;

    try {
      this.saleReturns = await this.saleDetailFlowFacade.loadReturns(this.sale.id);
    } catch (error) {
      this.saleReturns = [];
      this.returnsLoadError = resolveAdminApiErrorMessage(error, 'No se pudieron cargar las devoluciones.');
    } finally {
      this.loadingReturns = false;
      this.cdr.detectChanges();
    }
  }

  private initializeReturnDraft(): void {
    this.returnDraft = this.saleDetailFacade.initializeReturnDraft(this.sale);
  }
}
