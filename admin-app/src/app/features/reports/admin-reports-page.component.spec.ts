import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';

import { AdminReportsPageComponent } from './admin-reports-page.component';

describe('AdminReportsPageComponent', () => {
  let apiMock: {
    getSalesDailyReport: ReturnType<typeof vi.fn>;
    getTopProductsReport: ReturnType<typeof vi.fn>;
    getLowStockReport: ReturnType<typeof vi.fn>;
    getTopCustomersReport: ReturnType<typeof vi.fn>;
    getPendingOrdersReport: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminReportsPageComponent],
      providers: [
        {
          provide: AdminApiService,
          useValue: apiMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AdminReportsPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      getSalesDailyReport: vi.fn(),
      getTopProductsReport: vi.fn(),
      getLowStockReport: vi.fn(),
      getTopCustomersReport: vi.fn(),
      getPendingOrdersReport: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('recarga reportes con filtros operativos aplicados', async () => {
    const component = await createComponent();
    apiMock.getSalesDailyReport.mockReturnValue(of({ from: '2026-03-01', to: '2026-03-08', items: [] }));
    apiMock.getTopProductsReport.mockReturnValue(
      of({
        from: '2026-03-01',
        to: '2026-03-08',
        mode: 'units',
        limit: 5,
        items: [{ productId: 1, productName: 'Arduino Uno', skuId: 101, skuCode: 'UNO-R3', unitsSold: 7, moneySold: 84 }]
      })
    );
    apiMock.getLowStockReport.mockReturnValue(
      of({
        threshold: 3,
        mode: 'lte-threshold',
        items: [{ skuId: 101, skuCode: 'UNO-R3', productId: 1, productName: 'Arduino Uno', currentStock: 2, minStock: 4, effectiveThreshold: 3 }]
      })
    );
    apiMock.getTopCustomersReport.mockReturnValue(
      of({
        from: '2026-03-01',
        to: '2026-03-08',
        limit: 5,
        items: [{ customerId: 9, fullName: 'Ada Lovelace', phone: '099', totalSales: 2, moneySpent: 25 }]
      })
    );
    apiMock.getPendingOrdersReport.mockReturnValue(
      of({
        channel: 'WEB',
        statuses: ['CONFIRMADO'],
        total: 1,
        items: [
          {
            orderId: 44,
            publicCode: 'WEB-44',
            channel: 'WEB',
            status: 'CONFIRMADO',
            createdAt: '2026-03-08T00:00:00.000Z',
            updatedAt: '2026-03-08T00:00:00.000Z',
            checkoutPlacedAt: null,
            confirmedAt: null,
            packedAt: null,
            shippedAt: null,
            deliveredAt: null,
            cancelledAt: null,
            customer: null,
            notes: null,
            itemsCount: 2,
            items: [],
            shipping: null
          }
        ]
      })
    );
    component.from = '2026-03-01';
    component.to = '2026-03-08';
    component.topLimit = 5;
    component.lowStockThreshold = 3;
    component.pendingChannel = 'WEB';

    await component.reload();

    expect(apiMock.getSalesDailyReport).toHaveBeenCalledWith({
      from: '2026-03-01',
      to: '2026-03-08'
    });
    expect(apiMock.getTopProductsReport).toHaveBeenCalledWith({
      from: '2026-03-01',
      to: '2026-03-08',
      limit: 5,
      mode: 'units'
    });
    expect(apiMock.getLowStockReport).toHaveBeenCalledWith({
      threshold: 3
    });
    expect(apiMock.getTopCustomersReport).toHaveBeenCalledWith({
      from: '2026-03-01',
      to: '2026-03-08',
      limit: 5
    });
    expect(apiMock.getPendingOrdersReport).toHaveBeenCalledWith({
      channel: 'WEB'
    });
    expect(component.topProducts?.items).toHaveLength(1);
    expect(component.pendingOrders?.total).toBe(1);
  });

  it('limpia filtros y vuelve a los valores por defecto', async () => {
    const component = await createComponent();
    apiMock.getSalesDailyReport.mockReturnValue(of({ from: null, to: null, items: [] }));
    apiMock.getTopProductsReport.mockReturnValue(of({ from: null, to: null, mode: 'units', limit: 10, items: [] }));
    apiMock.getLowStockReport.mockReturnValue(of({ threshold: null, mode: 'default', items: [] }));
    apiMock.getTopCustomersReport.mockReturnValue(of({ from: null, to: null, limit: 10, items: [] }));
    apiMock.getPendingOrdersReport.mockReturnValue(of({ channel: 'WEB', statuses: [], total: 0, items: [] }));
    component.from = '2026-03-01';
    component.to = '2026-03-08';
    component.topLimit = 3;
    component.lowStockThreshold = 2;
    component.pendingChannel = 'MOSTRADOR';

    await component.resetFilters();

    expect(component.from).toBe('');
    expect(component.to).toBe('');
    expect(component.topLimit).toBe(10);
    expect(component.lowStockThreshold).toBeNull();
    expect(component.pendingChannel).toBeNull();
    expect(apiMock.getTopProductsReport).toHaveBeenCalledWith({
      from: undefined,
      to: undefined,
      limit: 10,
      mode: 'units'
    });
    expect(apiMock.getPendingOrdersReport).toHaveBeenCalledWith({
      channel: null
    });
  });

  it('muestra error cuando falla la carga de reportes', async () => {
    const component = await createComponent();
    apiMock.getSalesDailyReport.mockReturnValue(throwError(() => new Error('fallo reportes')));
    apiMock.getTopProductsReport.mockReturnValue(of({ from: null, to: null, mode: 'units', limit: 10, items: [] }));
    apiMock.getLowStockReport.mockReturnValue(of({ threshold: null, mode: 'default', items: [] }));
    apiMock.getTopCustomersReport.mockReturnValue(of({ from: null, to: null, limit: 10, items: [] }));
    apiMock.getPendingOrdersReport.mockReturnValue(of({ channel: 'WEB', statuses: [], total: 0, items: [] }));

    await component.ngOnInit();

    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('fallo reportes');
  });
});
