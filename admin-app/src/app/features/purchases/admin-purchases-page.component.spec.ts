import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminSessionService } from '../../core/auth/admin-session.service';

import { AdminPurchasesPageComponent } from './admin-purchases-page.component';

describe('AdminPurchasesPageComponent', () => {
  let apiMock: {
    createPurchase: ReturnType<typeof vi.fn>;
    listPurchases: ReturnType<typeof vi.fn>;
    listSuppliers: ReturnType<typeof vi.fn>;
    listSkus: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminPurchasesPageComponent],
      providers: [
        provideRouter([]),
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

    return TestBed.createComponent(AdminPurchasesPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      createPurchase: vi.fn(),
      listPurchases: vi.fn(),
      listSuppliers: vi.fn(),
      listSkus: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('bloquea SKU repetido dentro de una compra', async () => {
    const component = await createComponent();
    component.purchaseForm = {
      supplierId: 4,
      notes: '',
      items: [
        { skuId: 701, quantity: 1, unitCost: 2.5 },
        { skuId: 701, quantity: 3, unitCost: 2.5 }
      ]
    };

    await component.savePurchase();

    expect(component.actionMessage).toBe(
      'No repitas el mismo SKU dentro de una compra. Combina cantidades en una sola linea.'
    );
    expect(apiMock.createPurchase).not.toHaveBeenCalled();
  });

  it('registra compra valida y reinicia el formulario', async () => {
    const component = await createComponent();
    apiMock.createPurchase.mockReturnValue(of({ id: 33 }));
    apiMock.listPurchases.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );

    component.purchaseForm = {
      supplierId: 4,
      notes: '  reposicion mensual ',
      items: [{ skuId: 701, quantity: 3, unitCost: 2.5 }]
    };

    await component.savePurchase();

    expect(apiMock.createPurchase).toHaveBeenCalledWith({
      supplierId: 4,
      notes: 'reposicion mensual',
      items: [{ skuId: 701, quantity: 3, unitCost: 2.5 }]
    }, {
      idempotencyKey: expect.stringContaining('purchase-create:')
    });
    expect(component.actionMessage).toBe('Compra #33 registrada correctamente.');
    expect(component.purchaseForm.items).toEqual([{ skuId: null, quantity: 1, unitCost: null }]);
  });
});
