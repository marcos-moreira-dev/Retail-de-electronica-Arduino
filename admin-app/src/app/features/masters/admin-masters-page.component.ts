import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminCustomer, AdminSupplier } from '../../core/api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../../core/api/admin-api.utils';
import { AdminSessionService } from '../../core/auth/admin-session.service';
import { formatAdminBoolean } from '../../shared/utils/admin-format.utils';

type MasterKind = 'customers' | 'suppliers';

type CustomerFormState = {
  fullName: string;
  phone: string;
  email: string;
  cedulaRuc: string;
  address: string;
};

type SupplierFormState = {
  name: string;
  phone: string;
  email: string;
  address: string;
};

@Component({
  selector: 'app-admin-masters-page',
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
          <h1 class="admin-title">{{ pageTitle() }}</h1>
          <p class="admin-copy">{{ pageSubtitle() }}</p>
        </div>

        <article class="admin-panel" *ngIf="canManageCurrentKind(); else readOnlyMaster">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 10px;font-family:var(--font-display);">{{ formTitle() }}</h2>
              <p class="admin-copy" style="margin:0;">{{ formCopy() }}</p>
            </div>
            <span class="admin-badge">{{ submitLabel() }}</span>
          </div>

          <form
            *ngIf="kind === 'customers'"
            class="admin-form-grid admin-form-grid--2"
            style="margin-top:18px;"
            (ngSubmit)="saveCustomer()"
          >
            <label class="admin-field">
              <span>Nombre completo</span>
              <input [(ngModel)]="customerForm.fullName" name="customerFullName" placeholder="Maria Lopez" />
            </label>

            <label class="admin-field">
              <span>Telefono</span>
              <input [(ngModel)]="customerForm.phone" name="customerPhone" placeholder="0999999999" />
            </label>

            <label class="admin-field">
              <span>Correo</span>
              <input [(ngModel)]="customerForm.email" name="customerEmail" placeholder="cliente@email.com" />
            </label>

            <label class="admin-field">
              <span>Cedula o RUC</span>
              <input [(ngModel)]="customerForm.cedulaRuc" name="customerCedulaRuc" placeholder="0912345678" />
            </label>

            <label class="admin-field admin-field--full">
              <span>Direccion</span>
              <textarea
                [(ngModel)]="customerForm.address"
                name="customerAddress"
                placeholder="Direccion fiscal o comercial"
              ></textarea>
            </label>

            <div class="admin-form-actions admin-field--full">
              <button class="admin-button admin-button--primary" type="submit" [disabled]="formSaving">
                {{ formSaving ? 'Guardando...' : submitLabel() }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetCurrentForm()">
                Limpiar
              </button>
            </div>
          </form>

          <form
            *ngIf="kind === 'suppliers'"
            class="admin-form-grid admin-form-grid--2"
            style="margin-top:18px;"
            (ngSubmit)="saveSupplier()"
          >
            <label class="admin-field">
              <span>Nombre</span>
              <input [(ngModel)]="supplierForm.name" name="supplierName" placeholder="Proveedor Electronica SA" />
            </label>

            <label class="admin-field">
              <span>Telefono</span>
              <input [(ngModel)]="supplierForm.phone" name="supplierPhone" placeholder="042345678" />
            </label>

            <label class="admin-field">
              <span>Correo</span>
              <input [(ngModel)]="supplierForm.email" name="supplierEmail" placeholder="ventas@proveedor.com" />
            </label>

            <label class="admin-field admin-field--full">
              <span>Direccion</span>
              <textarea
                [(ngModel)]="supplierForm.address"
                name="supplierAddress"
                placeholder="Direccion comercial del proveedor"
              ></textarea>
            </label>

            <div class="admin-form-actions admin-field--full">
              <button class="admin-button admin-button--primary" type="submit" [disabled]="formSaving">
                {{ formSaving ? 'Guardando...' : submitLabel() }}
              </button>
              <button class="admin-button admin-button--secondary" type="button" (click)="resetCurrentForm()">
                Limpiar
              </button>
            </div>
          </form>
        </article>

        <ng-template #readOnlyMaster>
          <article class="admin-panel">
            <h2 style="margin:0 0 10px;font-family:var(--font-display);">Modo consulta</h2>
            <p class="admin-copy" style="margin:0;">
              {{
                kind === 'customers'
                  ? 'Solo ADMIN y VENDEDOR pueden crear o editar clientes.'
                  : 'Solo ADMIN y BODEGA pueden crear o editar proveedores.'
              }}
            </p>
          </article>
        </ng-template>

        <form class="admin-panel" (ngSubmit)="applyFilters()" style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;">
          <label style="flex:1 1 320px;">
            <span class="admin-copy" style="display:block;margin-bottom:8px;">Buscar</span>
            <input
              [(ngModel)]="searchTerm"
              name="searchTerm"
              [placeholder]="searchPlaceholder()"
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

        <div *ngIf="errorMessage" class="admin-panel" style="border-color: rgba(220, 38, 38, 0.22); color: var(--admin-danger);">
          {{ errorMessage }}
        </div>

        <div *ngIf="actionMessage" class="admin-panel" style="border-color: rgba(15, 118, 110, 0.22); color: var(--admin-brand);">
          {{ actionMessage }}
        </div>

        <article class="admin-panel" *ngIf="hasRows(); else emptyState">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">
            <strong>{{ total }} registros</strong>
            <span class="admin-badge">Pagina {{ page }} de {{ totalPages }}</span>
          </div>

          <table class="admin-table" *ngIf="kind === 'customers'">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Contacto</th>
                <th>Documento</th>
                <th>Estado</th>
                <th>Actualizado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of customers">
                <td>
                  <strong>{{ item.fullName }}</strong>
                  <div class="admin-copy">#{{ item.id }}</div>
                </td>
                <td>{{ item.email || item.phone || 'Sin contacto' }}</td>
                <td>{{ item.cedulaRuc || 'Sin documento' }}</td>
                <td>{{ booleanLabel(item.active, 'Activo', 'Inactivo') }}</td>
                <td>{{ item.updatedAt | date: 'short' }}</td>
                <td>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;" *ngIf="canManageCurrentKind(); else customerReadOnly">
                    <button class="admin-button admin-button--secondary" type="button" (click)="editCustomer(item)">
                      Editar
                    </button>
                    <button
                      class="admin-button admin-button--secondary"
                      type="button"
                      [disabled]="savingId === item.id"
                      (click)="toggleCustomerActive(item)"
                    >
                      {{ item.active ? 'Desactivar' : 'Activar' }}
                    </button>
                  </div>
                  <ng-template #customerReadOnly>
                    <span class="admin-copy">Solo lectura</span>
                  </ng-template>
                </td>
              </tr>
            </tbody>
          </table>

          <table class="admin-table" *ngIf="kind === 'suppliers'">
            <thead>
              <tr>
                <th>Proveedor</th>
                <th>Contacto</th>
                <th>Direccion</th>
                <th>Estado</th>
                <th>Actualizado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of suppliers">
                <td>
                  <strong>{{ item.name }}</strong>
                  <div class="admin-copy">#{{ item.id }}</div>
                </td>
                <td>{{ item.email || item.phone || 'Sin contacto' }}</td>
                <td>{{ item.address || 'Sin direccion' }}</td>
                <td>{{ booleanLabel(item.active, 'Activo', 'Inactivo') }}</td>
                <td>{{ item.updatedAt | date: 'short' }}</td>
                <td>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;" *ngIf="canManageCurrentKind(); else supplierReadOnly">
                    <button class="admin-button admin-button--secondary" type="button" (click)="editSupplier(item)">
                      Editar
                    </button>
                    <button
                      class="admin-button admin-button--secondary"
                      type="button"
                      [disabled]="savingId === item.id"
                      (click)="toggleSupplierActive(item)"
                    >
                      {{ item.active ? 'Desactivar' : 'Activar' }}
                    </button>
                  </div>
                  <ng-template #supplierReadOnly>
                    <span class="admin-copy">Solo lectura</span>
                  </ng-template>
                </td>
              </tr>
            </tbody>
          </table>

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
              {{ loading ? loadingLabel() : emptyLabel() }}
            </h2>
            <p class="admin-copy">{{ emptyCopy() }}</p>
          </article>
        </ng-template>
      </div>
    </section>
  `
})
/**
 * Consolida clientes y proveedores en una unica pantalla maestra manteniendo el estado de carga
 * alineado con la primera consulta para evitar renders inconsistentes al cambiar de kind.
 */
export class AdminMastersPageComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);

  protected readonly session = inject(AdminSessionService);

  protected kind: MasterKind = 'customers';
  protected customers: AdminCustomer[] = [];
  protected suppliers: AdminSupplier[] = [];
  protected searchTerm = '';
  protected loading = true;
  protected errorMessage: string | null = null;
  protected actionMessage: string | null = null;
  protected savingId: number | null = null;
  protected formSaving = false;
  protected page = 1;
  protected totalPages = 1;
  protected total = 0;

  protected editingCustomerId: number | null = null;
  protected editingSupplierId: number | null = null;
  protected customerForm: CustomerFormState = this.createEmptyCustomerForm();
  protected supplierForm: SupplierFormState = this.createEmptySupplierForm();

  async ngOnInit(): Promise<void> {
    this.kind = (this.route.snapshot.data['kind'] as MasterKind) || 'customers';
    await this.load();
  }

  protected pageTitle(): string {
    return this.kind === 'customers' ? 'Clientes' : 'Proveedores';
  }

  protected pageSubtitle(): string {
    return this.kind === 'customers'
      ? 'Maestro real de clientes conectados a ventas y pedidos.'
      : 'Maestro real de proveedores conectado a compras e inventario.';
  }

  protected formTitle(): string {
    if (this.kind === 'customers') {
      return this.editingCustomerId ? `Editar cliente #${this.editingCustomerId}` : 'Registrar cliente';
    }

    return this.editingSupplierId ? `Editar proveedor #${this.editingSupplierId}` : 'Registrar proveedor';
  }

  protected formCopy(): string {
    return this.kind === 'customers'
      ? 'Registra clientes comerciales o actualiza sus datos base para pedidos y ventas.'
      : 'Mantiene al dia la base de proveedores usada por compras e inventario.';
  }

  protected submitLabel(): string {
    if (this.kind === 'customers') {
      return this.editingCustomerId ? 'Guardar cambios' : 'Crear cliente';
    }

    return this.editingSupplierId ? 'Guardar cambios' : 'Crear proveedor';
  }

  protected searchPlaceholder(): string {
    return this.kind === 'customers'
      ? 'Cliente, telefono, correo o documento...'
      : 'Proveedor, telefono o correo...';
  }

  protected loadingLabel(): string {
    return this.kind === 'customers' ? 'Cargando clientes...' : 'Cargando proveedores...';
  }

  protected emptyLabel(): string {
    return this.kind === 'customers'
      ? 'No hay clientes para esos filtros.'
      : 'No hay proveedores para esos filtros.';
  }

  protected emptyCopy(): string {
    return 'Ajusta filtros o registra datos maestros para ver resultados aqui.';
  }

  protected canManageCurrentKind(): boolean {
    return this.kind === 'customers'
      ? this.session.hasAnyRole(['ADMIN', 'VENDEDOR'])
      : this.session.hasAnyRole(['ADMIN', 'BODEGA']);
  }

  protected booleanLabel(value: boolean, positive: string, negative: string): string {
    return formatAdminBoolean(value, positive, negative);
  }

  protected hasRows(): boolean {
    return this.customers.length > 0 || this.suppliers.length > 0;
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

  protected editCustomer(item: AdminCustomer): void {
    this.editingCustomerId = item.id;
    this.customerForm = {
      fullName: item.fullName,
      phone: item.phone ?? '',
      email: item.email ?? '',
      cedulaRuc: item.cedulaRuc ?? '',
      address: item.address ?? ''
    };
    this.actionMessage = null;
  }

  protected editSupplier(item: AdminSupplier): void {
    this.editingSupplierId = item.id;
    this.supplierForm = {
      name: item.name,
      phone: item.phone ?? '',
      email: item.email ?? '',
      address: item.address ?? ''
    };
    this.actionMessage = null;
  }

  protected resetCurrentForm(): void {
    if (this.kind === 'customers') {
      this.editingCustomerId = null;
      this.customerForm = this.createEmptyCustomerForm();
      return;
    }

    this.editingSupplierId = null;
    this.supplierForm = this.createEmptySupplierForm();
  }

  protected async saveCustomer(): Promise<void> {
    const payload = this.buildCustomerPayload();
    if (!payload) {
      return;
    }

    this.formSaving = true;
    this.actionMessage = null;

    try {
      if (this.editingCustomerId) {
        await firstValueFrom(this.api.updateCustomer(this.editingCustomerId, payload));
        this.actionMessage = 'Cliente actualizado correctamente.';
      } else {
        await firstValueFrom(this.api.createCustomer(payload));
        this.actionMessage = 'Cliente creado correctamente.';
      }

      this.resetCurrentForm();
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo guardar el cliente.');
    } finally {
      this.formSaving = false;
    }
  }

  protected async saveSupplier(): Promise<void> {
    const payload = this.buildSupplierPayload();
    if (!payload) {
      return;
    }

    this.formSaving = true;
    this.actionMessage = null;

    try {
      if (this.editingSupplierId) {
        await firstValueFrom(this.api.updateSupplier(this.editingSupplierId, payload));
        this.actionMessage = 'Proveedor actualizado correctamente.';
      } else {
        await firstValueFrom(this.api.createSupplier(payload));
        this.actionMessage = 'Proveedor creado correctamente.';
      }

      this.resetCurrentForm();
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo guardar el proveedor.');
    } finally {
      this.formSaving = false;
    }
  }

  protected async toggleCustomerActive(item: AdminCustomer): Promise<void> {
    this.savingId = item.id;
    this.actionMessage = null;

    try {
      await firstValueFrom(this.api.setCustomerActive(item.id, !item.active));
      this.actionMessage = 'Estado operativo de cliente actualizado.';
      await this.load();
    } catch (error) {
      this.actionMessage = resolveAdminApiErrorMessage(error, 'No se pudo completar la accion.');
    } finally {
      this.savingId = null;
    }
  }

  protected async toggleSupplierActive(item: AdminSupplier): Promise<void> {
    this.savingId = item.id;
    this.actionMessage = null;

    try {
      await firstValueFrom(this.api.setSupplierActive(item.id, !item.active));
      this.actionMessage = 'Estado operativo de proveedor actualizado.';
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
      if (this.kind === 'customers') {
        const response = await firstValueFrom(
          this.api.listCustomers({
            q: this.searchTerm.trim() || undefined,
            page: this.page,
            size: 10,
            sort: 'fullName',
            order: 'asc'
          })
        );
        this.customers = response.items;
        this.suppliers = [];
        this.page = response.page;
        this.totalPages = response.totalPages;
        this.total = response.total;
        return;
      }

      const response = await firstValueFrom(
        this.api.listSuppliers({
          q: this.searchTerm.trim() || undefined,
          page: this.page,
          size: 10,
          sort: 'name',
          order: 'asc'
        })
      );
      this.customers = [];
      this.suppliers = response.items;
      this.page = response.page;
      this.totalPages = response.totalPages;
      this.total = response.total;
    } catch (error) {
      this.customers = [];
      this.suppliers = [];
      this.errorMessage = resolveAdminApiErrorMessage(error, 'No se pudo cargar el modulo maestro.');
    } finally {
      this.loading = false;
    }
  }

  private createEmptyCustomerForm(): CustomerFormState {
    return {
      fullName: '',
      phone: '',
      email: '',
      cedulaRuc: '',
      address: ''
    };
  }

  private createEmptySupplierForm(): SupplierFormState {
    return {
      name: '',
      phone: '',
      email: '',
      address: ''
    };
  }

  private buildCustomerPayload():
    | {
        fullName: string;
        phone?: string;
        email?: string;
        cedulaRuc?: string;
        address?: string;
      }
    | null {
    const fullName = this.normalizeLabel(this.customerForm.fullName);
    if (fullName.length < 2) {
      this.actionMessage = 'El cliente necesita un nombre de al menos 2 caracteres.';
      return null;
    }

    try {
      return {
        fullName,
        phone: this.normalizeOptionalPhone(this.customerForm.phone, 'cliente'),
        email: this.normalizeOptionalEmail(this.customerForm.email, 'cliente'),
        cedulaRuc: this.normalizeOptionalCedulaRuc(this.customerForm.cedulaRuc),
        address: this.normalizeOptionalText(this.customerForm.address)
      };
    } catch (error) {
      this.actionMessage = error instanceof Error ? error.message : 'No se pudo validar el cliente.';
      return null;
    }
  }

  private buildSupplierPayload():
    | {
        name: string;
        phone?: string;
        email?: string;
        address?: string;
      }
    | null {
    const name = this.normalizeLabel(this.supplierForm.name);
    if (name.length < 2) {
      this.actionMessage = 'El proveedor necesita un nombre de al menos 2 caracteres.';
      return null;
    }

    try {
      return {
        name,
        phone: this.normalizeOptionalPhone(this.supplierForm.phone, 'proveedor'),
        email: this.normalizeOptionalEmail(this.supplierForm.email, 'proveedor'),
        address: this.normalizeOptionalText(this.supplierForm.address)
      };
    } catch (error) {
      this.actionMessage = error instanceof Error ? error.message : 'No se pudo validar el proveedor.';
      return null;
    }
  }

  private normalizeLabel(value: string): string {
    return value
      .trim()
      .replace(/\s+/g, ' ');
  }

  private normalizeOptionalText(value: string): string | undefined {
    const normalized = this.normalizeLabel(value);
    return normalized.length > 0 ? normalized : undefined;
  }

  private normalizeOptionalPhone(value: string, entityLabel: 'cliente' | 'proveedor'): string | undefined {
    const normalized = this.normalizeOptionalText(value);
    if (!normalized) {
      return undefined;
    }

    const compact = normalized.replace(/[\s()-]+/g, '');
    if (!/^\+?\d{7,15}$/.test(compact)) {
      throw new Error(`El telefono del ${entityLabel} debe contener entre 7 y 15 digitos.`);
    }

    return compact;
  }

  private normalizeOptionalEmail(value: string, entityLabel: 'cliente' | 'proveedor'): string | undefined {
    const normalized = this.normalizeOptionalText(value)?.toLowerCase();
    if (!normalized) {
      return undefined;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      throw new Error(`El correo del ${entityLabel} no tiene un formato valido.`);
    }

    return normalized;
  }

  private normalizeOptionalCedulaRuc(value: string): string | undefined {
    const normalized = this.normalizeOptionalText(value);
    if (!normalized) {
      return undefined;
    }

    const compact = normalized.replace(/\s+/g, '');
    if (!/^\d{10}(\d{3})?$/.test(compact)) {
      throw new Error('La cedula o RUC debe tener 10 o 13 digitos.');
    }

    return compact;
  }
}
