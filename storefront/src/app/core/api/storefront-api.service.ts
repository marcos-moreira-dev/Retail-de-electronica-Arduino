import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, timeout } from 'rxjs';

import { STOREFRONT_RUNTIME_CONFIG } from '../config/storefront-runtime-config';
import {
  ApiResponse,
  CheckoutSimulation,
  CreateStorefrontAddressPayload,
  CreateStorefrontOrderPayload,
  GoogleLoginPayload,
  SetStorefrontCartItemPayload,
  SimulateCheckoutPayload,
  StorefrontCart,
  StorefrontCategorySummary,
  StorefrontCustomerAddress,
  StorefrontCustomerProfileResponse,
  StorefrontCustomerSessionResponse,
  StorefrontOrder,
  StorefrontOrderListResponse,
  StorefrontOrderTracking,
  StorefrontProductDetail,
  StorefrontProductListResponse,
  UpdateStorefrontAddressPayload,
  UpdateStorefrontProfilePayload
} from './storefront-api.models';
import { unwrapApiResponse } from './storefront-api.utils';

@Injectable({ providedIn: 'root' })
export class StorefrontApiService {
  private static readonly REQUEST_TIMEOUT_MS = 10000;
  private readonly http = inject(HttpClient);
  private readonly runtimeConfig = inject(STOREFRONT_RUNTIME_CONFIG);

  listCategories(): Observable<StorefrontCategorySummary[]> {
    return this.get('/storefront/categories');
  }

  listProducts(params: {
    q?: string;
    categoryId?: number | null;
    page?: number;
    size?: number;
  }): Observable<StorefrontProductListResponse> {
    return this.get('/storefront/products', {
      q: params.q,
      categoryId: params.categoryId,
      page: params.page,
      size: params.size
    });
  }

  getProduct(productId: number): Observable<StorefrontProductDetail> {
    return this.get(`/storefront/products/${productId}`);
  }

  loginWithGoogle(payload: GoogleLoginPayload): Observable<StorefrontCustomerSessionResponse> {
    return this.post('/storefront/auth/google', payload);
  }

  getMe(): Observable<StorefrontCustomerProfileResponse | null> {
    return this.get('/storefront/auth/me');
  }

  /**
   * Revoca la sesion autenticada del comprador para que el backend invalide el token antes de que
   * el frontend limpie el estado local y devuelva al flujo de acceso.
   */
  logout(): Observable<{ revoked: boolean }> {
    return this.post('/storefront/auth/logout', {});
  }

  updateMe(
    payload: UpdateStorefrontProfilePayload
  ): Observable<StorefrontCustomerProfileResponse | null> {
    return this.patch('/storefront/auth/me', payload);
  }

  listAddresses(): Observable<StorefrontCustomerAddress[]> {
    return this.get('/storefront/addresses');
  }

  createAddress(payload: CreateStorefrontAddressPayload): Observable<StorefrontCustomerAddress> {
    return this.post('/storefront/addresses', payload);
  }

  updateAddress(
    addressId: number,
    payload: UpdateStorefrontAddressPayload
  ): Observable<StorefrontCustomerAddress> {
    return this.patch(`/storefront/addresses/${addressId}`, payload);
  }

  setPreferredAddress(addressId: number): Observable<StorefrontCustomerAddress> {
    return this.patch(`/storefront/addresses/${addressId}/preferred`, {});
  }

  deleteAddress(addressId: number): Observable<StorefrontCustomerAddress> {
    return this.delete(`/storefront/addresses/${addressId}`);
  }

  getCart(): Observable<StorefrontCart> {
    return this.get('/storefront/cart');
  }

  setCartItem(payload: SetStorefrontCartItemPayload): Observable<StorefrontCart> {
    return this.put('/storefront/cart/items', payload);
  }

  removeCartItem(skuId: number): Observable<StorefrontCart> {
    return this.delete(`/storefront/cart/items/${skuId}`);
  }

  clearCart(): Observable<StorefrontCart> {
    return this.delete('/storefront/cart');
  }

  simulateCheckout(payload: SimulateCheckoutPayload): Observable<CheckoutSimulation> {
    return this.post('/storefront/checkout/simulate', payload);
  }

  /**
   * Confirma el checkout del comprador permitiendo una llave de idempotencia opcional para que un
   * reintento del navegador recupere la misma orden en vez de duplicar la mutacion critica.
   */
  checkout(
    payload: CreateStorefrontOrderPayload,
    options?: { idempotencyKey?: string | null }
  ): Observable<StorefrontOrder> {
    return this.post('/storefront/orders/checkout', payload, {
      'Idempotency-Key': options?.idempotencyKey?.trim() || undefined
    });
  }

  listOrders(params?: { page?: number; size?: number }): Observable<StorefrontOrderListResponse> {
    return this.get('/storefront/orders', {
      page: params?.page,
      size: params?.size
    });
  }

  getOrder(publicCode: string): Observable<StorefrontOrder> {
    return this.get(`/storefront/orders/${publicCode}`);
  }

  getOrderTracking(publicCode: string): Observable<StorefrontOrderTracking> {
    return this.get(`/storefront/orders/${publicCode}/tracking`);
  }

  private get<T>(
    path: string,
    query?: Record<string, string | number | boolean | null | undefined>
  ): Observable<T> {
    return this.http
      .get<ApiResponse<T>>(this.buildUrl(path), {
        params: this.buildParams(query),
        withCredentials: true
      })
      .pipe(timeout(StorefrontApiService.REQUEST_TIMEOUT_MS))
      .pipe(unwrapApiResponse<T>());
  }

  private post<T>(
    path: string,
    body: unknown,
    headers?: Record<string, string | undefined>
  ): Observable<T> {
    return this.http
      .post<ApiResponse<T>>(this.buildUrl(path), body, {
        headers: this.buildHeaders(headers),
        withCredentials: true
      })
      .pipe(timeout(StorefrontApiService.REQUEST_TIMEOUT_MS), unwrapApiResponse<T>());
  }

  private put<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .put<ApiResponse<T>>(this.buildUrl(path), body, {
        withCredentials: true
      })
      .pipe(timeout(StorefrontApiService.REQUEST_TIMEOUT_MS), unwrapApiResponse<T>());
  }

  private patch<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .patch<ApiResponse<T>>(this.buildUrl(path), body, {
        withCredentials: true
      })
      .pipe(timeout(StorefrontApiService.REQUEST_TIMEOUT_MS), unwrapApiResponse<T>());
  }

  private delete<T>(path: string): Observable<T> {
    return this.http
      .delete<ApiResponse<T>>(this.buildUrl(path), {
        withCredentials: true
      })
      .pipe(timeout(StorefrontApiService.REQUEST_TIMEOUT_MS), unwrapApiResponse<T>());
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
