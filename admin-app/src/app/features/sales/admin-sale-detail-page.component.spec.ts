import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';

import { AdminSaleDetailPageComponent } from './admin-sale-detail-page.component';

describe('AdminSaleDetailPageComponent', () => {
  let apiMock: {
    createSaleReturn: ReturnType<typeof vi.fn>;
    getSale: ReturnType<typeof vi.fn>;
    listSaleReturns: ReturnType<typeof vi.fn>;
    updateSaleStatus: ReturnType<typeof vi.fn>;
    addSalePayment: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminSaleDetailPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AdminApiService,
          useValue: apiMock
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: '1' })
            }
          }
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AdminSaleDetailPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      createSaleReturn: vi.fn(),
      getSale: vi.fn(),
      listSaleReturns: vi.fn(),
      updateSaleStatus: vi.fn(),
      addSalePayment: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('bloquea devoluciones que superan el remanente permitido', async () => {
    const component = await createComponent();
    component.sale = {
      id: 1,
      status: 'CERRADA',
      items: [
        {
          id: 11,
          skuId: 501,
          quantity: 2,
          unitPrice: '5.00',
          discount: '0.00',
          sku: {
            product: { name: 'Arduino Uno', category: { name: 'Placas' } },
            skuCode: 'UNO-R3'
          }
        }
      ]
    };
    component.saleReturns = [
      {
        id: 99,
        items: [{ skuId: 501, quantity: 1, condition: 'NUEVO' }]
      }
    ];
    component.returnDraft = {
      501: {
        quantity: 2,
        condition: 'NUEVO'
      }
    };

    await component.createReturn();

    expect(component.returnActionMessage).toBe(
      'La devolucion para SKU 501 supera el remanente permitido (1).'
    );
    expect(component.returnActionMessageTone).toBe('error');
    expect(apiMock.createSaleReturn).not.toHaveBeenCalled();
  });

  it('registra devolucion y deja mensaje de exito', async () => {
    const component = await createComponent();
    component.sale = {
      id: 1,
      status: 'CERRADA',
      items: [
        {
          id: 11,
          skuId: 501,
          quantity: 2,
          unitPrice: '5.00',
          discount: '0.00',
          sku: {
            product: { name: 'Arduino Uno', category: { name: 'Placas' } },
            skuCode: 'UNO-R3'
          }
        }
      ]
    };
    component.saleReturns = [];
    component.returnReasonCode = 'FALLA_TECNICA';
    component.returnReason = 'Pin defectuoso';
    component.returnDraft = {
      501: {
        quantity: 1,
        condition: 'DEFECTUOSO'
      }
    };
    apiMock.createSaleReturn.mockReturnValue(of({ id: 701 }));
    apiMock.getSale.mockReturnValue(
      of({
        id: 1,
        status: 'CERRADA',
        items: component.sale.items,
        payments: [],
        movements: [],
        returns: []
      })
    );
    apiMock.listSaleReturns.mockReturnValue(
      of({
        items: [
          {
            id: 701,
            reasonCode: 'FALLA_TECNICA',
            reason: 'Pin defectuoso',
            createdBy: { name: 'Admin' },
            items: [{ skuId: 501, quantity: 1, condition: 'DEFECTUOSO' }]
          }
        ],
        page: 1,
        limit: 100,
        total: 1,
        totalPages: 1
      })
    );

    await component.createReturn();

    expect(apiMock.createSaleReturn).toHaveBeenCalledWith(1, {
      reasonCode: 'FALLA_TECNICA',
      reason: 'Pin defectuoso',
      items: [{ skuId: 501, quantity: 1, condition: 'DEFECTUOSO' }]
    }, {
      idempotencyKey: expect.stringContaining('sale-return:')
    });
    expect(component.returnActionMessage).toBe('Devolucion registrada correctamente.');
    expect(component.returnActionMessageTone).toBe('success');
  });
});
