import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { StorefrontCart } from '../api/storefront-api.models';
import { StorefrontApiService } from '../api/storefront-api.service';
import { StorefrontSessionService } from '../auth/storefront-session.service';

import { StorefrontCartStateService } from './storefront-cart.state.service';

describe('StorefrontCartStateService', () => {
  let apiMock: {
    getCart: ReturnType<typeof vi.fn>;
    setCartItem: ReturnType<typeof vi.fn>;
    removeCartItem: ReturnType<typeof vi.fn>;
    clearCart: ReturnType<typeof vi.fn>;
  };
  let initializedSignal: ReturnType<typeof signal<boolean>>;
  let authenticatedSignal: ReturnType<typeof signal<boolean>>;

  function cartResponse(overrides: Partial<StorefrontCart> = {}): StorefrontCart {
    return {
      cartId: 14,
      items: [
        {
          skuId: 101,
          skuCode: 'UNO-LAB-B',
          product: {
            id: 15,
            name: 'Starter UNO Lab'
          },
          brand: 'Arduino',
          version: 'R3',
          quantity: 2,
          unitPrice: '21.00',
          subtotal: '42.00',
          availabilityStatus: 'IN_STOCK',
          canCheckout: true
        }
      ],
      totals: {
        totalItems: 2,
        subtotal: '42.00'
      },
      ...overrides
    };
  }

  beforeEach(() => {
    apiMock = {
      getCart: vi.fn(),
      setCartItem: vi.fn(),
      removeCartItem: vi.fn(),
      clearCart: vi.fn()
    };
    initializedSignal = signal(false);
    authenticatedSignal = signal(false);

    TestBed.configureTestingModule({
      providers: [
        {
          provide: StorefrontApiService,
          useValue: apiMock
        },
        {
          provide: StorefrontSessionService,
          useValue: {
            initialized: computed(() => initializedSignal()),
            isAuthenticated: computed(() => authenticatedSignal())
          }
        }
      ]
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('no intenta cargar carrito si la sesion no esta autenticada', async () => {
    const service = TestBed.inject(StorefrontCartStateService);

    const result = await service.load();

    expect(result).toBeNull();
    expect(apiMock.getCart).not.toHaveBeenCalled();
    expect(service.cart()).toBeNull();
    expect(service.totalItems()).toBe(0);
  });

  it('carga el carrito autenticado y expone totalItems', async () => {
    authenticatedSignal.set(true);
    apiMock.getCart.mockReturnValue(of(cartResponse()));
    const service = TestBed.inject(StorefrontCartStateService);

    const cart = await service.load();

    expect(apiMock.getCart).toHaveBeenCalledTimes(1);
    expect(cart?.cartId).toBe(14);
    expect(service.cart()?.items.length).toBe(1);
    expect(service.totalItems()).toBe(2);
  });

  it('actualiza el estado cuando se agrega o modifica un item', async () => {
    apiMock.setCartItem.mockReturnValue(
      of(
        cartResponse({
          totals: {
            totalItems: 4,
            subtotal: '84.00'
          },
          items: [
            {
              skuId: 101,
              skuCode: 'UNO-LAB-B',
              product: {
                id: 15,
                name: 'Starter UNO Lab'
              },
              brand: 'Arduino',
              version: 'R3',
              quantity: 4,
              unitPrice: '21.00',
              subtotal: '84.00',
              availabilityStatus: 'IN_STOCK',
              canCheckout: true
            }
          ]
        })
      )
    );
    const service = TestBed.inject(StorefrontCartStateService);

    const cart = await service.setItem(101, 4);

    expect(apiMock.setCartItem).toHaveBeenCalledWith({ skuId: 101, quantity: 4 });
    expect(cart.totals.totalItems).toBe(4);
    expect(service.totalItems()).toBe(4);
    expect(service.errorMessage()).toBeNull();
  });

  it('limpia el carrito cuando la sesion se cierra', async () => {
    apiMock.getCart.mockReturnValue(of(cartResponse()));
    initializedSignal.set(true);
    authenticatedSignal.set(true);
    const service = TestBed.inject(StorefrontCartStateService);

    await service.load();

    expect(service.cart()?.cartId).toBe(14);

    authenticatedSignal.set(false);
    TestBed.flushEffects();

    expect(service.cart()).toBeNull();
    expect(service.totalItems()).toBe(0);
    expect(service.errorMessage()).toBeNull();
  });

  it('propaga error legible cuando falla la carga del carrito', async () => {
    authenticatedSignal.set(true);
    apiMock.getCart.mockReturnValue(throwError(() => new Error('Backend carrito no disponible')));
    const service = TestBed.inject(StorefrontCartStateService);

    await expect(service.load()).rejects.toThrow('Backend carrito no disponible');

    expect(service.loading()).toBe(false);
    expect(service.errorMessage()).toBe('Backend carrito no disponible');
  });

  it('vaciar carrito reemplaza el estado con la respuesta del backend', async () => {
    apiMock.clearCart.mockReturnValue(
      of({
        cartId: 14,
        items: [],
        totals: {
          totalItems: 0,
          subtotal: '0.00'
        }
      })
    );
    const service = TestBed.inject(StorefrontCartStateService);

    const cart = await service.clear();

    expect(apiMock.clearCart).toHaveBeenCalledTimes(1);
    expect(cart.items).toEqual([]);
    expect(service.totalItems()).toBe(0);
  });
});
