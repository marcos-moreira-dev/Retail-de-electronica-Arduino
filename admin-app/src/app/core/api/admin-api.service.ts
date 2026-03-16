import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, timeout } from 'rxjs';

import { ADMIN_RUNTIME_CONFIG } from '../config/admin-runtime-config';
import {
  AddAdminOrderItemPayload,
  CreateAdminOrderShippingPayload,
  AddAdminSalePaymentPayload,
  AdminApiResponse,
  AdminAuditLog,
  AdminCategory,
  AdminCurrentUser,
  AdminCustomer,
  AdminDashboardAlerts,
  AdminDashboardSummary,
  AdminInventoryListResponse,
  AdminInventoryMovement,
  AdminInventoryStockItem,
  AdminPaginatedResponse,
  AdminLoginPayload,
  AdminLoginResponse,
  AdminOrderChannel,
  AdminOrderDetail,
  AdminOrderListResponse,
  AdminOrderStatus,
  AdminMovementType,
  AdminProduct,
  AdminPurchaseDetail,
  AdminPurchaseListResponse,
  AdminPurchaseStatus,
  AdminReportLowStock,
  AdminReportPendingOrders,
  AdminReportSalesDaily,
  AdminReportTopCustomers,
  AdminReportTopProducts,
  AdminRole,
  AdminSaleDetail,
  AdminSaleListItem,
  AdminSaleReturnDetail,
  AdminSaleReturnListItem,
  AdminSaleStatus,
  AdminShippingDetail,
  AdminShippingStatus,
  AdminShippingType,
  CreateAdminOrderPayload,
  CreateAdminSalePayload,
  CreateAdminSaleReturnPayload,
  CreateAdminUserPayload,
  AdminUser,
  AdminUserListResponse,
  AdminSku,
  AdminSupplier,
  CreateAdminCategoryPayload,
  CreateAdminCustomerPayload,
  CreateAdminInventoryAdjustmentPayload,
  CreateAdminProductPayload,
  CreateAdminPurchasePayload,
  CreateAdminSkuPayload,
  CreateAdminSupplierPayload,
  UpdateAdminOrderItemPayload,
  UpdateAdminOrderPayload,
  UpdateAdminOrderShippingPayload,
  UpdateAdminOrderStatusPayload,
  UpdateAdminCategoryPayload,
  UpdateAdminCustomerPayload,
  UpdateAdminProductPayload,
  UpdateAdminSaleStatusPayload,
  UpdateAdminPurchaseStatusPayload,
  UpdateAdminSkuPayload,
  UpdateAdminSupplierPayload,
  UpdateAdminUserPayload
} from './admin-api.models';
import { unwrapAdminApiResponse } from './admin-api.utils';

@Injectable({ providedIn: 'root' })
/**
 * Centraliza el acceso HTTP administrativo con una politica de timeout comun para que las vistas
 * no queden bloqueadas indefinidamente cuando el backend o el proxy devoran una solicitud.
 */
export class AdminApiService {
  private static readonly REQUEST_TIMEOUT_MS = 10000;
  private readonly http = inject(HttpClient);
  private readonly runtimeConfig = inject(ADMIN_RUNTIME_CONFIG);

  login(payload: AdminLoginPayload): Observable<AdminLoginResponse> {
    return this.post('/auth/login', payload);
  }

  getMe(): Observable<AdminCurrentUser> {
    return this.get('/auth/me');
  }

  /**
   * Revoca la sesion administrativa actual para que el backend invalide el bearer emitido antes de
   * limpiar el estado local del navegador.
   */
  logout(): Observable<{ revoked: boolean }> {
    return this.post('/auth/logout', {});
  }

  getDashboardSummary(params?: { from?: string; to?: string }): Observable<AdminDashboardSummary> {
    return this.get('/dashboard/summary', params);
  }

  getDashboardAlerts(params?: {
    pendingOrderHours?: number;
    pendingPurchaseDays?: number;
    lowStockMargin?: number;
  }): Observable<AdminDashboardAlerts> {
    return this.get('/dashboard/alerts', params);
  }

  /**
   * Lista usuarios administrativos con filtros de busqueda, paginacion y ordenamiento para que el
   * backoffice pueda mantener cuentas y roles sin depender de consultas manuales en Swagger.
   */
  listUsers(params?: {
    q?: string;
    page?: number;
    size?: number;
    sort?: 'id' | 'name' | 'username' | 'active' | 'createdAt';
    order?: 'asc' | 'desc';
  }): Observable<AdminUserListResponse> {
    return this.get('/users', params);
  }

  /**
   * Obtiene el detalle puntual de una cuenta administrativa cuando una pantalla necesita reabrirla
   * fuera del listado principal o confirmar el estado persistido del usuario.
   */
  getUser(id: number): Observable<AdminUser> {
    return this.get(`/users/${id}`);
  }

  /**
   * Crea usuarios administrativos usando el contrato del backend para delegar hash de password y
   * verificacion de unicidad del username en la capa de negocio central.
   */
  createUser(payload: CreateAdminUserPayload): Observable<AdminUser> {
    return this.post('/users', payload);
  }

  /**
   * Actualiza datos base o credenciales de una cuenta administrativa preservando que la mutacion
   * real de username y password siga validandose del lado del backend.
   */
  updateUser(id: number, payload: UpdateAdminUserPayload): Observable<AdminUser> {
    return this.patch(`/users/${id}`, payload);
  }

  /**
   * Activa o suspende una cuenta administrativa sin borrarla, manteniendo historial y auditoria de
   * la identidad asociada aunque ya no pueda iniciar sesion.
   */
  setUserActive(id: number, active: boolean): Observable<AdminUser> {
    return this.patch(`/users/${id}/activate`, { active });
  }

  /**
   * Devuelve el catalogo de roles del sistema para poblar selectores y matrices de permisos dentro
   * del backoffice, usando el backend como fuente de verdad de nombres y ordenamiento.
   */
  listRoles(params?: {
    sort?: 'id' | 'name' | 'createdAt';
    order?: 'asc' | 'desc';
  }): Observable<AdminRole[]> {
    return this.get('/roles', params);
  }

  listOrders(params?: {
    q?: string;
    status?: AdminOrderStatus | null;
    channel?: AdminOrderChannel | null;
    shippingType?: AdminShippingType | null;
    shippingStatus?: AdminShippingStatus | null;
    hasShipping?: boolean | null;
    page?: number;
    size?: number;
    sort?: 'createdAt' | 'updatedAt' | 'checkoutPlacedAt' | 'status' | 'channel';
    order?: 'asc' | 'desc';
  }): Observable<AdminOrderListResponse> {
    return this.get('/orders', {
      q: params?.q,
      status: params?.status,
      channel: params?.channel,
      shippingType: params?.shippingType,
      shippingStatus: params?.shippingStatus,
      hasShipping: params?.hasShipping,
      page: params?.page,
      size: params?.size,
      sort: params?.sort,
      order: params?.order
    });
  }

  getOrder(id: number): Observable<AdminOrderDetail> {
    return this.get(`/orders/${id}`);
  }

  createOrder(
    payload: CreateAdminOrderPayload,
    options?: { idempotencyKey?: string | null }
  ): Observable<AdminOrderDetail> {
    return this.post('/orders', payload, {
      'Idempotency-Key': options?.idempotencyKey?.trim() || undefined
    });
  }

  updateOrder(id: number, payload: UpdateAdminOrderPayload): Observable<AdminOrderDetail> {
    return this.patch(`/orders/${id}`, payload);
  }

  updateOrderStatus(
    id: number,
    payload: UpdateAdminOrderStatusPayload
  ): Observable<AdminOrderDetail> {
    return this.patch(`/orders/${id}/status`, payload);
  }

  addOrderItem(id: number, payload: AddAdminOrderItemPayload): Observable<AdminOrderDetail> {
    return this.post(`/orders/${id}/items`, payload);
  }

  updateOrderItem(
    id: number,
    itemId: number,
    payload: UpdateAdminOrderItemPayload
  ): Observable<AdminOrderDetail> {
    return this.patch(`/orders/${id}/items/${itemId}`, payload);
  }

  deleteOrderItem(id: number, itemId: number): Observable<AdminOrderDetail> {
    return this.http
      .delete<AdminApiResponse<AdminOrderDetail>>(this.buildUrl(`/orders/${id}/items/${itemId}`), {
        withCredentials: true
      })
      .pipe(timeout(AdminApiService.REQUEST_TIMEOUT_MS), unwrapAdminApiResponse<AdminOrderDetail>());
  }

  createOrderShipping(
    id: number,
    payload: CreateAdminOrderShippingPayload,
    options?: { idempotencyKey?: string | null }
  ): Observable<AdminShippingDetail> {
    return this.post(`/orders/${id}/shipping`, payload, {
      'Idempotency-Key': options?.idempotencyKey?.trim() || undefined
    });
  }

  updateOrderShipping(
    id: number,
    payload: UpdateAdminOrderShippingPayload
  ): Observable<AdminShippingDetail> {
    return this.patch(`/orders/${id}/shipping`, payload);
  }

  listInventoryStock(params?: {
    q?: string;
    page?: number;
    size?: number;
    sort?: 'skuCode' | 'minStock' | 'referencePrice' | 'createdAt';
    order?: 'asc' | 'desc';
  }): Observable<AdminInventoryListResponse<AdminInventoryStockItem>> {
    return this.get('/inventory/stock', {
      q: params?.q,
      page: params?.page,
      size: params?.size,
      sort: params?.sort,
      order: params?.order
    });
  }

  listInventoryMovements(params?: {
    skuId?: number | null;
    type?: AdminMovementType | null;
    page?: number;
    size?: number;
    sort?: 'createdAt' | 'quantity' | 'type' | 'skuId';
    order?: 'asc' | 'desc';
  }): Observable<AdminInventoryListResponse<AdminInventoryMovement>> {
    return this.get('/inventory/movements', {
      skuId: params?.skuId,
      type: params?.type,
      page: params?.page,
      size: params?.size,
      sort: params?.sort,
      order: params?.order
    });
  }

  createInventoryAdjustment(
    payload: CreateAdminInventoryAdjustmentPayload,
    options?: { idempotencyKey?: string | null }
  ): Observable<AdminInventoryMovement> {
    return this.post('/inventory/adjustments', payload, {
      'Idempotency-Key': options?.idempotencyKey?.trim() || undefined
    });
  }

  listPurchases(params?: {
    status?: AdminPurchaseStatus | null;
    page?: number;
    size?: number;
    sort?: 'createdAt' | 'updatedAt' | 'status' | 'receivedAt';
    order?: 'asc' | 'desc';
  }): Observable<AdminPurchaseListResponse> {
    return this.get('/purchases', {
      status: params?.status,
      page: params?.page,
      size: params?.size,
      sort: params?.sort,
      order: params?.order
    });
  }

  getPurchase(id: number): Observable<AdminPurchaseDetail> {
    return this.get(`/purchases/${id}`);
  }

  createPurchase(
    payload: CreateAdminPurchasePayload,
    options?: { idempotencyKey?: string | null }
  ): Observable<AdminPurchaseDetail> {
    return this.post('/purchases', payload, {
      'Idempotency-Key': options?.idempotencyKey?.trim() || undefined
    });
  }

  updatePurchaseStatus(
    id: number,
    payload: UpdateAdminPurchaseStatusPayload
  ): Observable<AdminPurchaseDetail> {
    return this.patch(`/purchases/${id}/status`, payload);
  }

  listCategories(params?: {
    q?: string;
    page?: number;
    size?: number;
    sort?: 'id' | 'name' | 'active' | 'published' | 'createdAt';
    order?: 'asc' | 'desc';
  }): Observable<AdminPaginatedResponse<AdminCategory>> {
    return this.get('/categories', params);
  }

  createCategory(payload: CreateAdminCategoryPayload): Observable<AdminCategory> {
    return this.post('/categories', payload);
  }

  updateCategory(id: number, payload: UpdateAdminCategoryPayload): Observable<AdminCategory> {
    return this.patch(`/categories/${id}`, payload);
  }

  setCategoryActive(id: number, active: boolean): Observable<AdminCategory> {
    return this.patch(`/categories/${id}/activate`, { active });
  }

  setCategoryPublished(id: number, published: boolean): Observable<AdminCategory> {
    return this.patch(`/categories/${id}/publish`, { published });
  }

  listProducts(params?: {
    q?: string;
    categoryId?: number | null;
    page?: number;
    size?: number;
    sort?: 'id' | 'name' | 'active' | 'published' | 'createdAt';
    order?: 'asc' | 'desc';
  }): Observable<AdminPaginatedResponse<AdminProduct>> {
    return this.get('/products', params);
  }

  createProduct(payload: CreateAdminProductPayload): Observable<AdminProduct> {
    return this.post('/products', payload);
  }

  updateProduct(id: number, payload: UpdateAdminProductPayload): Observable<AdminProduct> {
    return this.patch(`/products/${id}`, payload);
  }

  setProductActive(id: number, active: boolean): Observable<AdminProduct> {
    return this.patch(`/products/${id}/activate`, { active });
  }

  setProductPublished(id: number, published: boolean): Observable<AdminProduct> {
    return this.patch(`/products/${id}/publish`, { published });
  }

  listSkus(params?: {
    q?: string;
    productId?: number | null;
    active?: boolean | null;
    page?: number;
    size?: number;
    sort?: 'id' | 'skuCode' | 'active' | 'published' | 'referencePrice' | 'minStock' | 'createdAt';
    order?: 'asc' | 'desc';
  }): Observable<AdminPaginatedResponse<AdminSku>> {
    return this.get('/skus', params);
  }

  createSku(payload: CreateAdminSkuPayload): Observable<AdminSku> {
    return this.post('/skus', payload);
  }

  updateSku(id: number, payload: UpdateAdminSkuPayload): Observable<AdminSku> {
    return this.patch(`/skus/${id}`, payload);
  }

  setSkuActive(id: number, active: boolean): Observable<AdminSku> {
    return this.patch(`/skus/${id}/activate`, { active });
  }

  setSkuPublished(id: number, published: boolean): Observable<AdminSku> {
    return this.patch(`/skus/${id}/publish`, { published });
  }

  listSales(params?: {
    status?: AdminSaleStatus | null;
    from?: string;
    to?: string;
    page?: number;
    size?: number;
    sort?: 'createdAt' | 'updatedAt' | 'status' | 'closedAt';
    order?: 'asc' | 'desc';
  }): Observable<AdminPaginatedResponse<AdminSaleListItem>> {
    return this.get('/sales', params);
  }

  getSale(id: number): Observable<AdminSaleDetail> {
    return this.get(`/sales/${id}`);
  }

  createSale(
    payload: CreateAdminSalePayload,
    options?: { idempotencyKey?: string | null }
  ): Observable<AdminSaleDetail> {
    return this.post('/sales', payload, {
      'Idempotency-Key': options?.idempotencyKey?.trim() || undefined
    });
  }

  updateSaleStatus(id: number, payload: UpdateAdminSaleStatusPayload): Observable<AdminSaleDetail> {
    return this.patch(`/sales/${id}/status`, payload);
  }

  addSalePayment(
    id: number,
    payload: AddAdminSalePaymentPayload,
    options?: { idempotencyKey?: string | null }
  ): Observable<AdminSaleDetail> {
    return this.post(`/sales/${id}/payments`, payload, {
      'Idempotency-Key': options?.idempotencyKey?.trim() || undefined
    });
  }

  listSaleReturns(params: {
    saleId: number;
    page?: number;
    size?: number;
    sort?: 'id' | 'createdAt' | 'reasonCode' | 'createdById';
    order?: 'asc' | 'desc';
  }): Observable<AdminPaginatedResponse<AdminSaleReturnListItem>> {
    return this.get(`/sales/${params.saleId}/returns`, {
      page: params.page,
      size: params.size,
      sort: params.sort,
      order: params.order
    });
  }

  getReturn(id: number): Observable<AdminSaleReturnDetail> {
    return this.get(`/returns/${id}`);
  }

  createSaleReturn(
    saleId: number,
    payload: CreateAdminSaleReturnPayload,
    options?: { idempotencyKey?: string | null }
  ): Observable<AdminSaleReturnDetail> {
    return this.post(`/sales/${saleId}/returns`, payload, {
      'Idempotency-Key': options?.idempotencyKey?.trim() || undefined
    });
  }

  listCustomers(params?: {
    q?: string;
    page?: number;
    size?: number;
    sort?: 'id' | 'fullName' | 'active' | 'createdAt';
    order?: 'asc' | 'desc';
  }): Observable<AdminPaginatedResponse<AdminCustomer>> {
    return this.get('/customers', params);
  }

  createCustomer(payload: CreateAdminCustomerPayload): Observable<AdminCustomer> {
    return this.post('/customers', payload);
  }

  updateCustomer(id: number, payload: UpdateAdminCustomerPayload): Observable<AdminCustomer> {
    return this.patch(`/customers/${id}`, payload);
  }

  setCustomerActive(id: number, active: boolean): Observable<AdminCustomer> {
    return this.patch(`/customers/${id}/activate`, { active });
  }

  listSuppliers(params?: {
    q?: string;
    page?: number;
    size?: number;
    sort?: 'id' | 'name' | 'active' | 'createdAt';
    order?: 'asc' | 'desc';
  }): Observable<AdminPaginatedResponse<AdminSupplier>> {
    return this.get('/suppliers', params);
  }

  createSupplier(payload: CreateAdminSupplierPayload): Observable<AdminSupplier> {
    return this.post('/suppliers', payload);
  }

  updateSupplier(id: number, payload: UpdateAdminSupplierPayload): Observable<AdminSupplier> {
    return this.patch(`/suppliers/${id}`, payload);
  }

  setSupplierActive(id: number, active: boolean): Observable<AdminSupplier> {
    return this.patch(`/suppliers/${id}/activate`, { active });
  }

  getSalesDailyReport(params?: {
    from?: string;
    to?: string;
  }): Observable<AdminReportSalesDaily> {
    return this.get('/reports/sales/daily', params);
  }

  getTopProductsReport(params?: {
    from?: string;
    to?: string;
    limit?: number;
    mode?: 'units' | 'money';
  }): Observable<AdminReportTopProducts> {
    return this.get('/reports/sales/top-products', params);
  }

  getLowStockReport(params?: { threshold?: number }): Observable<AdminReportLowStock> {
    return this.get('/reports/inventory/low-stock', params);
  }

  getTopCustomersReport(params?: {
    from?: string;
    to?: string;
    limit?: number;
  }): Observable<AdminReportTopCustomers> {
    return this.get('/reports/customers/top', params);
  }

  getPendingOrdersReport(params?: {
    channel?: AdminOrderChannel | null;
  }): Observable<AdminReportPendingOrders> {
    return this.get('/reports/orders/pending', params);
  }

  listAuditLogs(params?: {
    module?: string;
    action?: string;
    entityType?: string;
    entityId?: number | null;
    userId?: number | null;
    requestId?: string;
    from?: string;
    to?: string;
    page?: number;
    size?: number;
    sort?: 'createdAt' | 'module' | 'action' | 'entityType';
    order?: 'asc' | 'desc';
  }): Observable<AdminPaginatedResponse<AdminAuditLog>> {
    return this.get('/audit/logs', params);
  }

  private get<T>(
    path: string,
    query?: Record<string, string | number | boolean | null | undefined>
  ): Observable<T> {
    return this.http
      .get<AdminApiResponse<T>>(this.buildUrl(path), {
        params: this.buildParams(query),
        withCredentials: true
      })
      .pipe(timeout(AdminApiService.REQUEST_TIMEOUT_MS), unwrapAdminApiResponse<T>());
  }

  private post<T>(
    path: string,
    body: unknown,
    headers?: Record<string, string | undefined>
  ): Observable<T> {
    return this.http
      .post<AdminApiResponse<T>>(this.buildUrl(path), body, {
        headers: this.buildHeaders(headers),
        withCredentials: true
      })
      .pipe(timeout(AdminApiService.REQUEST_TIMEOUT_MS), unwrapAdminApiResponse<T>());
  }

  private patch<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .patch<AdminApiResponse<T>>(this.buildUrl(path), body, {
        withCredentials: true
      })
      .pipe(timeout(AdminApiService.REQUEST_TIMEOUT_MS), unwrapAdminApiResponse<T>());
  }

  private buildUrl(path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.runtimeConfig.apiBaseUrl}${normalizedPath}`;
  }

  private buildParams(
    params?: Record<string, string | number | boolean | null | undefined>
  ): HttpParams | undefined {
    if (!params) {
      return undefined;
    }

    let httpParams = new HttpParams();

    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') {
        continue;
      }

      httpParams = httpParams.set(key, String(value));
    }

    return httpParams;
  }

  private buildHeaders(
    headers?: Record<string, string | undefined>
  ): Record<string, string> | undefined {
    if (!headers) {
      return undefined;
    }

    const normalizedHeaders: Record<string, string> = {};

    for (const [key, value] of Object.entries(headers)) {
      if (value === undefined || value === '') {
        continue;
      }

      normalizedHeaders[key] = value;
    }

    return Object.keys(normalizedHeaders).length > 0 ? normalizedHeaders : undefined;
  }
}
