import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { StorefrontCart } from '../../core/api/storefront-api.models';
import { StorefrontCartStateService } from '../../core/cart/storefront-cart.state.service';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';

import { CartPageComponent } from './cart-page.component';

describe('CartPageComponent', () => {
  let cartStateMock: {
    cart: ReturnType<typeof vi.fn>;
    loading: ReturnType<typeof vi.fn>;
    totalItems: ReturnType<typeof vi.fn>;
    setItem: ReturnType<typeof vi.fn>;
    removeItem: ReturnType<typeof vi.fn>;
    clear: ReturnType<typeof vi.fn>;
  };
  let sessionMock: {
    isAuthenticated: ReturnType<typeof vi.fn>;
  };

  function cartResponse(overrides: Partial<StorefrontCart> = {}): StorefrontCart {
    return {
      cartId: 7,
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
          availabilityStatus: 'LOW_STOCK',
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

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [CartPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: StorefrontCartStateService,
          useValue: cartStateMock
        },
        {
          provide: StorefrontSessionService,
          useValue: sessionMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(CartPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    vi.stubGlobal('confirm', vi.fn(() => true));
    cartStateMock = {
      cart: vi.fn(() => cartResponse()),
      loading: vi.fn(() => false),
      totalItems: vi.fn(() => 2),
      setItem: vi.fn(() => Promise.resolve(cartResponse())),
      removeItem: vi.fn(() =>
        Promise.resolve(cartResponse({ items: [], totals: { totalItems: 0, subtotal: '0.00' } }))
      ),
      clear: vi.fn(() =>
        Promise.resolve(cartResponse({ items: [], totals: { totalItems: 0, subtotal: '0.00' } }))
      )
    };
    sessionMock = {
      isAuthenticated: vi.fn(() => true)
    };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('expone resumen de items, subtotal y disponibilidad comercial', async () => {
    const component = await createComponent();
    const item = component.items[0];

    expect(component.subtotal).toBe(42);
    expect(component.availabilityLabel(item)).toBe('Stock limitado');
    expect(component.statusClass(item.availabilityStatus)).toBe('sf-status-pill--warn');
  });

  it('bloquea el avance a checkout cuando una linea no es elegible', async () => {
    cartStateMock.cart.mockReturnValue(
      cartResponse({
        items: [
          {
            ...cartResponse().items[0],
            canCheckout: false,
            availabilityStatus: 'OUT_OF_STOCK'
          }
        ]
      })
    );
    const component = await createComponent();

    expect(component.checkoutBlockedMessage).toContain('UNO-LAB-B');
  });

  it('decrementa cantidad usando setItem cuando el item tiene mas de una unidad', async () => {
    const component = await createComponent();

    await component.decrement(component.items[0]);

    expect(cartStateMock.setItem).toHaveBeenCalledWith(101, 1);
    expect(cartStateMock.removeItem).not.toHaveBeenCalled();
  });

  it('incrementa cantidad usando el estado central del carrito', async () => {
    const component = await createComponent();

    await component.increment(component.items[0]);

    expect(cartStateMock.setItem).toHaveBeenCalledWith(101, 3);
  });

  it('elimina el item cuando se intenta bajar de una unidad', async () => {
    const component = await createComponent();
    const singleItem = {
      ...component.items[0],
      quantity: 1
    };

    await component.decrement(singleItem);

    expect(cartStateMock.removeItem).toHaveBeenCalledWith(101);
  });

  it('muestra error legible cuando falla el vaciado del carrito', async () => {
    cartStateMock.clear.mockRejectedValue(new Error('No se pudo vaciar el carrito.'));
    const component = await createComponent();

    await component.clear();

    expect(component.errorMessage).toBe('No se pudo vaciar el carrito.');
  });

  it('no bloquea checkout cuando todas las lineas son elegibles', async () => {
    const component = await createComponent();

    expect(component.checkoutBlockedMessage).toBeNull();
  });
});
