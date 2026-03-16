import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';

import { AdminLogisticsPageComponent } from './admin-logistics-page.component';

describe('AdminLogisticsPageComponent', () => {
  let apiMock: {
    listOrders: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminLogisticsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AdminApiService,
          useValue: apiMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AdminLogisticsPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listOrders: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('envia filtros de shipping al cargar logistica', async () => {
    const component = await createComponent();
    apiMock.listOrders.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 12,
        total: 0,
        totalPages: 1
      })
    );
    component.searchTerm = 'uno';
    component.selectedOrderStatus = 'CONFIRMADO';
    component.selectedShippingType = 'ENVIO';
    component.selectedShippingStatus = 'EN_RUTA';
    component.shippingPresence = 'WITH';

    await component.applyFilters();

    expect(apiMock.listOrders).toHaveBeenCalledWith({
      q: 'uno',
      status: 'CONFIRMADO',
      shippingType: 'ENVIO',
      shippingStatus: 'EN_RUTA',
      hasShipping: true,
      page: 1,
      size: 12,
      sort: 'updatedAt',
      order: 'desc'
    });
  });

  it('calcula resumenes operativos desde los pedidos cargados', async () => {
    const component = await createComponent();
    component.orders = [
      {
        shipping: null
      },
      {
        shipping: { status: 'PENDIENTE' }
      },
      {
        shipping: { status: 'EN_RUTA' }
      },
      {
        shipping: { status: 'ENTREGADO' }
      }
    ];

    expect(component.ordersWithoutShipping()).toBe(1);
    expect(component.pendingShippingCount()).toBe(1);
    expect(component.enRouteShippingCount()).toBe(1);
  });
});
