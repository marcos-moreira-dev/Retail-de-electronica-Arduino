import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import {
  CheckoutSimulation,
  StorefrontCart,
  StorefrontCustomerAddress,
  StorefrontCustomerProfileResponse,
  StorefrontOrder
} from '../../core/api/storefront-api.models';
import { StorefrontApiService } from '../../core/api/storefront-api.service';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';
import { StorefrontCartStateService } from '../../core/cart/storefront-cart.state.service';

import { CheckoutPageComponent } from './checkout-page.component';

describe('CheckoutPageComponent', () => {
  let apiMock: {
    listAddresses: ReturnType<typeof vi.fn>;
    simulateCheckout: ReturnType<typeof vi.fn>;
    checkout: ReturnType<typeof vi.fn>;
  };
  let cartStateMock: {
    cart: ReturnType<typeof vi.fn>;
    totalItems: ReturnType<typeof vi.fn>;
    load: ReturnType<typeof vi.fn>;
  };
  let sessionMock: {
    isAuthenticated: ReturnType<typeof vi.fn>;
    profile: ReturnType<typeof vi.fn>;
  };

  function profileResponse(
    overrides: Partial<StorefrontCustomerProfileResponse> = {}
  ): StorefrontCustomerProfileResponse {
    return {
      account: {
        id: 22,
        provider: 'GOOGLE',
        email: 'cliente@example.com',
        emailVerified: true,
        avatarUrl: null
      },
      customer: {
        id: 30,
        fullName: 'Cliente Demo',
        email: 'cliente@example.com',
        phone: '0999999999',
        address: 'Direccion base'
      },
      checkoutDefaults: {
        contactPhone: '0999999999',
        contactEmail: 'cliente@example.com',
        shippingAddress: 'Direccion base',
        shippingReference: 'Casa azul',
        preferredAddressId: 10
      },
      ...overrides
    };
  }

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

  function addressResponse(overrides: Partial<StorefrontCustomerAddress> = {}): StorefrontCustomerAddress {
    return {
      id: 10,
      label: 'Casa',
      recipientName: 'Cliente Demo',
      phone: '0888888888',
      address: 'Quito Norte',
      reference: 'Puerta blanca',
      preferred: true,
      active: true,
      createdAt: '2026-03-01T10:00:00.000Z',
      updatedAt: '2026-03-01T10:00:00.000Z',
      ...overrides
    };
  }

  function simulationResponse(): CheckoutSimulation {
    return {
      simulationId: 'SIM-001',
      generatedAt: '2026-03-08T10:00:00.000Z',
      documentType: 'ORDEN_SIMULADA',
      legalDisclaimer: 'Documento no fiscal.',
      customer: {
        name: 'Cliente Demo',
        email: 'cliente@example.com',
        phone: '0999999999'
      },
      shipping: {
        type: 'ENVIO',
        address: 'Quito Norte',
        reference: 'Casa azul',
        estimatedDelivery: {
          shippingType: 'ENVIO',
          label: '24 a 48 horas',
          minHours: 24,
          maxHours: 48
        }
      },
      items: [
        {
          skuId: 101,
          skuCode: 'UNO-LAB-B',
          productName: 'Starter UNO Lab',
          quantity: 2,
          unitPrice: '21.00',
          subtotal: '42.00'
        }
      ],
      totals: {
        subtotal: '42.00',
        shippingCost: '3.50',
        total: '45.50'
      },
      downloadUrl: '/api/v1/storefront/checkout/simulations/SIM-001/download',
      pdfDownloadUrl: '/api/v1/storefront/checkout/simulations/SIM-001/download.pdf'
    };
  }

  function orderResponse(): StorefrontOrder {
    return {
      id: 80,
      publicCode: 'WEB-000080',
      channel: 'WEB',
      status: 'CONFIRMADO',
      createdAt: '2026-03-08T10:00:00.000Z',
      checkoutPlacedAt: '2026-03-08T10:05:00.000Z',
      confirmedAt: '2026-03-08T10:06:00.000Z',
      packedAt: null,
      shippedAt: null,
      deliveredAt: null,
      cancelledAt: null,
      notes: 'Entregar en horario laboral',
      customer: {
        id: 30,
        fullName: 'Cliente Demo',
        email: 'cliente@example.com',
        phone: '0999999999'
      },
      shipping: {
        type: 'ENVIO',
        status: 'PENDIENTE',
        address: 'Quito Norte',
        reference: 'Casa azul',
        contact: '0999999999',
        contactEmail: 'cliente@example.com',
        estimatedDelivery: {
          shippingType: 'ENVIO',
          label: '24 a 48 horas',
          minHours: 24,
          maxHours: 48
        }
      },
      items: [
        {
          skuId: 101,
          skuCode: 'UNO-LAB-B',
          productName: 'Starter UNO Lab',
          quantity: 2,
          estimatedPrice: '21.00',
          subtotal: '42.00'
        }
      ],
      totals: {
        subtotal: '42.00',
        shippingCost: '3.50',
        total: '45.50'
      },
      timeline: [],
      downloadUrl: '/api/v1/storefront/orders/WEB-000080/download',
      pdfDownloadUrl: '/api/v1/storefront/orders/WEB-000080/download.pdf'
    };
  }

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [CheckoutPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: StorefrontApiService,
          useValue: apiMock
        },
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

    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    return TestBed.createComponent(CheckoutPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listAddresses: vi.fn(),
      simulateCheckout: vi.fn(),
      checkout: vi.fn()
    };
    cartStateMock = {
      cart: vi.fn(() => cartResponse()),
      totalItems: vi.fn(() => 2),
      load: vi.fn(() => Promise.resolve(cartResponse()))
    };
    sessionMock = {
      isAuthenticated: vi.fn(() => true),
      profile: vi.fn(() => profileResponse())
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('carga direcciones y corrige preferredAddressId cuando el default ya no existe', async () => {
    sessionMock.profile.mockReturnValue(
      profileResponse({
        checkoutDefaults: {
          contactPhone: '0999999999',
          contactEmail: 'cliente@example.com',
          shippingAddress: 'Direccion base',
          shippingReference: 'Casa azul',
          preferredAddressId: 999
        }
      })
    );
    apiMock.listAddresses.mockReturnValue(of([addressResponse()]));
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.listAddresses).toHaveBeenCalledTimes(1);
    expect(component.contactPhone).toBe('0999999999');
    expect(component.manualAddress).toBe('Direccion base');
    expect(component.reference).toBe('Casa azul');
    expect(component.selectedAddressId).toBe(10);
  });

  it('simula checkout con payload completo usando la direccion resuelta', async () => {
    apiMock.listAddresses.mockReturnValue(of([addressResponse()]));
    apiMock.simulateCheckout.mockReturnValue(of(simulationResponse()));
    const component = await createComponent();
    await component.ngOnInit();

    await component.simulate();

    expect(apiMock.simulateCheckout).toHaveBeenCalledWith({
      customerName: 'Cliente Demo',
      customerEmail: 'cliente@example.com',
      contactPhone: '0999999999',
      shippingType: 'ENVIO',
      address: 'Quito Norte',
      reference: 'Casa azul',
      notes: undefined,
      items: [{ skuId: 101, quantity: 2 }]
    });
    expect(component.simulation?.simulationId).toBe('SIM-001');
    expect(component.errorMessage).toBeNull();
  });

  it('bloquea la simulacion cuando el carrito tiene items no elegibles', async () => {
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
    apiMock.listAddresses.mockReturnValue(of([addressResponse()]));
    const component = await createComponent();
    await component.ngOnInit();

    expect(component.canSimulate()).toBe(false);
    expect(component.simulationReadinessMessage()).toContain('UNO-LAB-B');
  });

  it('pide simular primero antes de confirmar la orden', async () => {
    apiMock.listAddresses.mockReturnValue(of([addressResponse()]));
    const component = await createComponent();
    await component.ngOnInit();

    await component.submit();

    expect(apiMock.checkout).not.toHaveBeenCalled();
    expect(component.errorMessage).toBe('Simula el checkout antes de confirmar la orden.');
  });

  it('bloquea el submit cuando el carrito contiene items no elegibles', async () => {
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
    apiMock.listAddresses.mockReturnValue(of([addressResponse()]));
    const component = await createComponent();
    await component.ngOnInit();
    component.simulation = simulationResponse();

    await component.submit();

    expect(apiMock.checkout).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('UNO-LAB-B');
  });

  it('confirma la orden, refresca carrito y navega al detalle creado', async () => {
    apiMock.listAddresses.mockReturnValue(of([addressResponse()]));
    apiMock.checkout.mockReturnValue(of(orderResponse()));
    const component = await createComponent();
    const router = TestBed.inject(Router);
    await component.ngOnInit();
    component.simulation = simulationResponse();

    await component.submit();

    expect(apiMock.checkout).toHaveBeenCalledWith({
      contactPhone: '0999999999',
      shippingType: 'ENVIO',
      addressId: 10,
      address: undefined,
      reference: 'Casa azul',
      notes: undefined
    }, {
      idempotencyKey: 'SIM-001'
    });
    expect(cartStateMock.load).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/ordenes', 'WEB-000080']);
    expect(component.errorMessage).toBeNull();
  });

  it('muestra error legible cuando falla la simulacion', async () => {
    apiMock.listAddresses.mockReturnValue(of([]));
    apiMock.simulateCheckout.mockReturnValue(
      throwError(() => new Error('Ingresa o selecciona una direccion para simular el checkout.'))
    );
    const component = await createComponent();
    await component.ngOnInit();
    component.manualAddress = '';
    component.contactPhone = '0999999999';

    await component.simulate();

    expect(component.simulation).toBeNull();
    expect(component.errorMessage).toBe('Ingresa o selecciona una direccion para simular el checkout.');
  });
});
