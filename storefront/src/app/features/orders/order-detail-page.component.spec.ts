import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { StorefrontOrder } from '../../core/api/storefront-api.models';
import { StorefrontApiService } from '../../core/api/storefront-api.service';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';

import { OrderDetailPageComponent } from './order-detail-page.component';

describe('OrderDetailPageComponent', () => {
  let apiMock: {
    getOrder: ReturnType<typeof vi.fn>;
  };
  let sessionMock: {
    isAuthenticated: ReturnType<typeof vi.fn>;
  };

  function orderResponse(overrides: Partial<StorefrontOrder> = {}): StorefrontOrder {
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
      notes: null,
      customer: {
        id: 30,
        fullName: 'Cliente Demo',
        email: 'cliente@example.com',
        phone: '0999999999'
      },
      shipping: {
        type: 'ENVIO',
        status: 'EN_RUTA',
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
      downloadUrl: '/download',
      pdfDownloadUrl: '/download.pdf',
      ...overrides
    };
  }

  async function createComponent(publicCode = 'WEB-000080') {
    await TestBed.configureTestingModule({
      imports: [OrderDetailPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: StorefrontApiService,
          useValue: apiMock
        },
        {
          provide: StorefrontSessionService,
          useValue: sessionMock
        },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of({
              get: (key: string) => (key === 'publicCode' ? publicCode : null)
            }),
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'publicCode' ? publicCode : null)
              }
            }
          }
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(OrderDetailPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      getOrder: vi.fn()
    };
    sessionMock = {
      isAuthenticated: vi.fn(() => true)
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('carga la orden y expone sus datos derivados', async () => {
    apiMock.getOrder.mockReturnValue(of(orderResponse()));
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.getOrder).toHaveBeenCalledWith('WEB-000080');
    expect(component.loading).toBe(false);
    expect(component.order.publicCode).toBe('WEB-000080');
    expect(component.orderStatusLabel()).toBe('Confirmado');
    expect(component.shippingTypeLabel()).toBe('Envio');
    expect(component.shippingStatusLabel()).toBe('En ruta');
    expect(component.totalValue()).toBe(45.5);
  });

  it('termina sin cargar si no hay sesion autenticada', async () => {
    sessionMock.isAuthenticated.mockReturnValue(false);
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.getOrder).not.toHaveBeenCalled();
    expect(component.loading).toBe(false);
    expect(component.order).toBeNull();
  });

  it('muestra error cuando la consulta del detalle falla', async () => {
    apiMock.getOrder.mockReturnValue(throwError(() => new Error('No se encontro la orden')));
    const component = await createComponent();

    await component.ngOnInit();

    expect(component.loading).toBe(false);
    expect(component.order).toBeNull();
    expect(component.errorMessage).toBe('No se encontro la orden');
  });
});
