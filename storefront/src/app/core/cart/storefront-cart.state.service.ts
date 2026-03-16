import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { StorefrontApiService } from '../api/storefront-api.service';
import { StorefrontCart } from '../api/storefront-api.models';
import { resolveApiErrorMessage } from '../api/storefront-api.utils';
import { StorefrontSessionService } from '../auth/storefront-session.service';

type CartState = {
  cart: StorefrontCart | null;
  loading: boolean;
  errorMessage: string | null;
};

@Injectable({ providedIn: 'root' })
/**
 * Mantiene el carrito del comprador como estado reactivo de aplicacion. Su punto didactico mas
 * importante es que el carrito depende de la sesion: cuando la sesion se hidrata o se pierde, el
 * estado del carrito debe reaccionar y no quedar mostrando datos de otra cuenta o de una sesion
 * ya caducada.
 */
export class StorefrontCartStateService {
  private readonly api = inject(StorefrontApiService);
  private readonly session = inject(StorefrontSessionService);
  private readonly state = signal<CartState>({
    cart: null,
    loading: false,
    errorMessage: null
  });

  readonly cart = computed(() => this.state().cart);
  readonly loading = computed(() => this.state().loading);
  readonly errorMessage = computed(() => this.state().errorMessage);
  readonly totalItems = computed(() => this.cart()?.totals.totalItems ?? 0);

  constructor() {
    /**
     * El `effect` evita que cada componente decida por su cuenta cuando cargar o limpiar el
     * carrito. Centralizar esa reaccion reduce bugs de sesion mezclada y deja una sola politica
     * para bootstrap, logout y rehidratacion.
     */
    effect(() => {
      if (!this.session.initialized()) {
        return;
      }

      if (!this.session.isAuthenticated()) {
        this.patchState({
          cart: null,
          loading: false,
          errorMessage: null
        });
        return;
      }

      void this.load();
    });
  }

  /**
   * Relee el carrito remoto cuando ya existe sesion valida. No intenta inventar un carrito local
   * para usuarios anonimos porque el modelo actual del storefront asocia la cesta a la cuenta del
   * comprador autenticado.
   */
  async load(): Promise<StorefrontCart | null> {
    if (!this.session.isAuthenticated()) {
      return null;
    }

    this.patchState({ loading: true, errorMessage: null });

    try {
      const cart = await firstValueFrom(this.api.getCart());
      this.patchState({
        cart,
        loading: false,
        errorMessage: null
      });
      return cart;
    } catch (error) {
      const message = resolveApiErrorMessage(error, 'No se pudo cargar el carrito.');
      this.patchState({ loading: false, errorMessage: message });
      throw error;
    }
  }

  async setItem(skuId: number, quantity: number): Promise<StorefrontCart> {
    this.patchState({ loading: true, errorMessage: null });

    try {
      const cart = await firstValueFrom(this.api.setCartItem({ skuId, quantity }));
      this.patchState({
        cart,
        loading: false,
        errorMessage: null
      });
      return cart;
    } catch (error) {
      const message = resolveApiErrorMessage(error, 'No se pudo actualizar el carrito.');
      this.patchState({ loading: false, errorMessage: message });
      throw error;
    }
  }

  async removeItem(skuId: number): Promise<StorefrontCart> {
    this.patchState({ loading: true, errorMessage: null });

    try {
      const cart = await firstValueFrom(this.api.removeCartItem(skuId));
      this.patchState({
        cart,
        loading: false,
        errorMessage: null
      });
      return cart;
    } catch (error) {
      const message = resolveApiErrorMessage(error, 'No se pudo quitar el item.');
      this.patchState({ loading: false, errorMessage: message });
      throw error;
    }
  }

  async clear(): Promise<StorefrontCart> {
    this.patchState({ loading: true, errorMessage: null });

    try {
      const cart = await firstValueFrom(this.api.clearCart());
      this.patchState({
        cart,
        loading: false,
        errorMessage: null
      });
      return cart;
    } catch (error) {
      const message = resolveApiErrorMessage(error, 'No se pudo vaciar el carrito.');
      this.patchState({ loading: false, errorMessage: message });
      throw error;
    }
  }

  private patchState(partial: Partial<CartState>): void {
    this.state.update((current) => ({
      ...current,
      ...partial
    }));
  }
}
