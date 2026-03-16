import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { StorefrontOrderTracking } from '../../core/api/storefront-api.models';
import { StorefrontApiService } from '../../core/api/storefront-api.service';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';

import { OrderTrackingPageComponent } from './order-tracking-page.component';

describe('OrderTrackingPageComponent', () => {
  let apiMock: {
    getOrderTracking: ReturnType<typeof vi.fn>;
  };
  let sessionMock: {
    isAuthenticated: ReturnType<typeof vi.fn>;
  };

  function trackingResponse(overrides: Partial<StorefrontOrderTracking> = {}): StorefrontOrderTracking {
    return {
      publicCode: 'WEB-000080',
      status: 'ENVIADO',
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
      timeline: [
        {
          key: 'confirmed',
          label: 'Orden confirmada',
          completed: true,
          occurredAt: '2026-03-08T10:06:00.000Z'
        }
      ],
      ...overrides
    };
  }

  async function createComponent(publicCode = 'WEB-000080') {
    await TestBed.configureTestingModule({
      imports: [OrderTrackingPageComponent],
      providers: [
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

    return TestBed.createComponent(OrderTrackingPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      getOrderTracking: vi.fn()
    };
    sessionMock = {
      isAuthenticated: vi.fn(() => true)
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('carga el tracking y expone etiquetas derivadas', async () => {
    apiMock.getOrderTracking.mockReturnValue(of(trackingResponse()));
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.getOrderTracking).toHaveBeenCalledWith('WEB-000080');
    expect(component.tracking.publicCode).toBe('WEB-000080');
    expect(component.orderStatusLabel()).toBe('Enviado');
    expect(component.shippingStatusLabel()).toBe('En ruta');
  });

  it('no consulta tracking cuando el comprador no esta autenticado', async () => {
    sessionMock.isAuthenticated.mockReturnValue(false);
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.getOrderTracking).not.toHaveBeenCalled();
    expect(component.tracking).toBeNull();
  });

  it('muestra error legible cuando falla la carga del tracking', async () => {
    apiMock.getOrderTracking.mockReturnValue(throwError(() => new Error('Tracking no disponible')));
    const component = await createComponent();

    await component.ngOnInit();

    expect(component.tracking).toBeNull();
    expect(component.errorMessage).toBe('Tracking no disponible');
  });
});
