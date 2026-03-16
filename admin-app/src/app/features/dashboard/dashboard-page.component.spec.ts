import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';

import { DashboardPageComponent } from './dashboard-page.component';

describe('DashboardPageComponent', () => {
  let apiMock: {
    getDashboardSummary: ReturnType<typeof vi.fn>;
    getDashboardAlerts: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        {
          provide: AdminApiService,
          useValue: apiMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(DashboardPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      getDashboardSummary: vi.fn(),
      getDashboardAlerts: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('carga resumen y alertas operativas al iniciar', async () => {
    const component = await createComponent();
    apiMock.getDashboardSummary.mockReturnValue(
      of({
        range: { from: null, to: null },
        kpis: {
          totalRevenue: 152.4,
          totalCollected: 120,
          pendingBalance: 32.4,
          closedSales: 8,
          averageTicket: 19.05,
          medianTicket: 18,
          ticketStdDev: 1.2,
          totalOrders: 14,
          webOrders: 9,
          pendingOrders: 3,
          pendingWebOrders: 2,
          pendingPurchases: 1,
          lowStockSkus: 4,
          returnDocuments: 0,
          returnRatePct: 0
        },
        modes: {
          paymentMethod: {
            value: 'EFECTIVO',
            frequency: 5,
            ties: []
          },
          orderChannel: {
            value: 'WEB',
            frequency: 9,
            ties: []
          }
        },
        leadTimes: {
          purchaseReceptionHours: {
            average: 48,
            median: 36
          },
          deliveryHours: {
            average: 12,
            median: 10
          }
        }
      })
    );
    apiMock.getDashboardAlerts.mockReturnValue(
      of({
        thresholds: {
          pendingOrderHours: 24,
          pendingPurchaseDays: 2,
          lowStockMargin: 1
        },
        totals: {
          total: 1,
          critical: 1,
          warning: 0,
          info: 0
        },
        items: [
          {
            type: 'LOW_STOCK',
            severity: 'critical',
            entityType: 'sku',
            entityId: 101,
            title: 'Stock bajo en UNO-R3',
            summary: 'El SKU UNO-R3 quedo por debajo del minimo.',
            occurredAt: '2026-03-08T00:00:00.000Z',
            metrics: {
              currentStock: 1
            }
          }
        ]
      })
    );

    await component.ngOnInit();

    expect(apiMock.getDashboardSummary).toHaveBeenCalledTimes(1);
    expect(apiMock.getDashboardAlerts).toHaveBeenCalledTimes(1);
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBeNull();
    expect(component.summary.kpis.totalOrders).toBe(14);
    expect(component.alerts).toEqual([
      {
        title: 'Stock bajo en UNO-R3',
        description: 'El SKU UNO-R3 quedo por debajo del minimo.',
        tone: 'admin-alert--critical'
      }
    ]);
  });

  it('expone KPIs legibles a partir del resumen cargado', async () => {
    const component = await createComponent();
    component.summary = {
      kpis: {
        totalRevenue: 99.5,
        closedSales: 6,
        totalOrders: 11,
        pendingOrders: 4,
        webOrders: 7,
        pendingWebOrders: 3,
        lowStockSkus: 2,
        pendingPurchases: 5
      }
    };

    expect(component.kpis).toEqual([
      {
        label: 'Ventas cerradas',
        value: '$99.50',
        note: '6 ventas'
      },
      {
        label: 'Pedidos totales',
        value: '11',
        note: '4 pendientes'
      },
      {
        label: 'Pedidos WEB',
        value: '7',
        note: '3 pendientes'
      },
      {
        label: 'Stock bajo',
        value: '2',
        note: '5 compras pendientes'
      }
    ]);
  });

  it('muestra error de carga si el backend falla', async () => {
    const component = await createComponent();
    apiMock.getDashboardSummary.mockReturnValue(throwError(() => new Error('fallo dashboard')));
    apiMock.getDashboardAlerts.mockReturnValue(
      of({
        thresholds: {
          pendingOrderHours: 24,
          pendingPurchaseDays: 2,
          lowStockMargin: 1
        },
        totals: {
          total: 0,
          critical: 0,
          warning: 0,
          info: 0
        },
        items: []
      })
    );

    await component.ngOnInit();

    expect(component.loading).toBe(false);
    expect(component.summary).toBeNull();
    expect(component.errorMessage).toBe('fallo dashboard');
  });
});
