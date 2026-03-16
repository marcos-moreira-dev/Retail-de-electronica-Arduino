import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { StorefrontOrder, StorefrontOrderListResponse } from '../../core/api/storefront-api.models';
import { StorefrontApiService } from '../../core/api/storefront-api.service';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';

import { OrdersPageComponent } from './orders-page.component';

describe('OrdersPageComponent', () => {
  let apiMock: {
    listOrders: ReturnType<typeof vi.fn>;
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
      downloadUrl: '/download',
      pdfDownloadUrl: '/download.pdf',
      ...overrides
    };
  }

  function listResponse(overrides: Partial<StorefrontOrderListResponse> = {}): StorefrontOrderListResponse {
    return {
      items: [orderResponse()],
      page: 1,
      limit: 10,
      totalItems: 1,
      totalPages: 1,
      ...overrides
    };
  }

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [OrdersPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: StorefrontApiService,
          useValue: apiMock
        },
        {
          provide: StorefrontSessionService,
          useValue: sessionMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(OrdersPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listOrders: vi.fn()
    };
    sessionMock = {
      isAuthenticated: vi.fn(() => true)
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('carga la primera pagina del historial al iniciar', async () => {
    apiMock.listOrders.mockReturnValue(of(listResponse({ totalPages: 3 })));
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.listOrders).toHaveBeenCalledWith({ page: 1, size: 10 });
    expect(component.orders).toHaveLength(1);
    expect(component.totalPages).toBe(3);
    expect(component.totalValue(component.orders[0])).toBe(45.5);
  });

  it('permite paginar y vuelve a consultar con la pagina solicitada', async () => {
    apiMock.listOrders
      .mockReturnValueOnce(of(listResponse({ page: 1, totalPages: 2 })))
      .mockReturnValueOnce(
        of(
          listResponse({
            page: 2,
            totalPages: 2,
            items: [orderResponse({ id: 81, publicCode: 'WEB-000081', status: 'ENVIADO' })]
          })
        )
      );
    const component = await createComponent();
    await component.ngOnInit();

    await component.goToPage(2);

    expect(apiMock.listOrders).toHaveBeenNthCalledWith(2, { page: 2, size: 10 });
    expect(component.page).toBe(2);
    expect(component.orders[0].publicCode).toBe('WEB-000081');
    expect(component.orderStatusLabel(component.orders[0])).toBe('Enviado');
  });

  it('no consulta ordenes cuando no hay sesion autenticada', async () => {
    sessionMock.isAuthenticated.mockReturnValue(false);
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.listOrders).not.toHaveBeenCalled();
    expect(component.orders).toEqual([]);
  });

  it('muestra error legible cuando falla la consulta de historial', async () => {
    apiMock.listOrders.mockReturnValue(throwError(() => new Error('Backend de ordenes no disponible')));
    const component = await createComponent();

    await component.ngOnInit();

    expect(component.errorMessage).toBe('Backend de ordenes no disponible');
    expect(component.orders).toEqual([]);
  });
});
