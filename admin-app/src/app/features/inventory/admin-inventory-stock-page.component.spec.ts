import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminSessionService } from '../../core/auth/admin-session.service';

import { AdminInventoryStockPageComponent } from './admin-inventory-stock-page.component';

describe('AdminInventoryStockPageComponent', () => {
  let apiMock: {
    createInventoryAdjustment: ReturnType<typeof vi.fn>;
    listInventoryStock: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminInventoryStockPageComponent],
      providers: [
        {
          provide: AdminApiService,
          useValue: apiMock
        },
        {
          provide: AdminSessionService,
          useValue: {
            hasAnyRole: vi.fn(() => true)
          }
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AdminInventoryStockPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      createInventoryAdjustment: vi.fn(),
      listInventoryStock: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('bloquea ajustes con cantidad 0', async () => {
    const component = await createComponent();
    component.adjustmentForm = {
      skuId: 501,
      quantity: 0,
      reasonCode: 'AJUSTE_MANUAL',
      reason: ''
    };

    await component.saveAdjustment();

    expect(component.actionMessage).toBe('La cantidad del ajuste debe ser un entero distinto de 0.');
    expect(apiMock.createInventoryAdjustment).not.toHaveBeenCalled();
  });

  it('registra ajuste valido, limpia formulario y recarga stock', async () => {
    const component = await createComponent();
    apiMock.createInventoryAdjustment.mockReturnValue(of({ id: 90 }));
    apiMock.listInventoryStock.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );

    component.adjustmentForm = {
      skuId: 501,
      quantity: -2,
      reasonCode: 'AJUSTE_MANUAL',
      reason: '  conteo fisico '
    };

    await component.saveAdjustment();

    expect(apiMock.createInventoryAdjustment).toHaveBeenCalledWith({
      skuId: 501,
      quantity: -2,
      reasonCode: 'AJUSTE_MANUAL',
      reason: 'conteo fisico'
    }, {
      idempotencyKey: expect.stringContaining('inventory-adjustment:')
    });
    expect(component.actionMessage).toBe('Ajuste manual registrado correctamente.');
    expect(component.adjustmentForm).toEqual({
      skuId: null,
      quantity: null,
      reasonCode: 'AJUSTE_MANUAL',
      reason: ''
    });
    expect(apiMock.listInventoryStock).toHaveBeenCalledTimes(2);
  });
});
