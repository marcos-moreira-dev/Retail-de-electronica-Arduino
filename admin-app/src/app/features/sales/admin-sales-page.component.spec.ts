import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminSessionService } from '../../core/auth/admin-session.service';

import { AdminSalesPageComponent } from './admin-sales-page.component';

describe('AdminSalesPageComponent', () => {
  let apiMock: {
    createSale: ReturnType<typeof vi.fn>;
    listSales: ReturnType<typeof vi.fn>;
    listCustomers: ReturnType<typeof vi.fn>;
    listSkus: ReturnType<typeof vi.fn>;
    listOrders: ReturnType<typeof vi.fn>;
    getOrder: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminSalesPageComponent],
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

    return TestBed.createComponent(AdminSalesPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      createSale: vi.fn(),
      listSales: vi.fn(),
      listCustomers: vi.fn(),
      listSkus: vi.fn(),
      listOrders: vi.fn(),
      getOrder: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('bloquea descuentos mayores al subtotal bruto de la linea', async () => {
    const component = await createComponent();

    component.saleForm = {
      customerId: null,
      orderId: null,
      notes: '',
      items: [{ skuId: 8, quantity: 1, unitPrice: 5, discount: 6 }]
    };

    await component.saveSale();

    expect(component.actionMessage).toBe('El descuento no puede superar el subtotal bruto de la linea.');
    expect(apiMock.createSale).not.toHaveBeenCalled();
  });

  it('bloquea SKU duplicado antes de registrar una venta', async () => {
    const component = await createComponent();

    component.saleForm = {
      customerId: null,
      orderId: null,
      notes: '',
      items: [
        { skuId: 8, quantity: 1, unitPrice: 5, discount: 0 },
        { skuId: 8, quantity: 2, unitPrice: 5, discount: 0 }
      ]
    };

    await component.saveSale();

    expect(component.actionMessage).toBe(
      'El SKU 8 esta repetido. Combina cantidades antes de registrar la venta.'
    );
    expect(apiMock.createSale).not.toHaveBeenCalled();
  });

  it('precarga cliente e items cuando se selecciona un pedido origen', async () => {
    const component = await createComponent();
    component.skuOptions = [
      {
        id: 501,
        skuCode: 'UNO-R3',
        referencePrice: '12.50',
        product: { name: 'Arduino Uno' }
      },
      {
        id: 502,
        skuCode: 'SENSOR-TEMP',
        referencePrice: '3.00',
        product: { name: 'Sensor Temp' }
      }
    ];
    apiMock.getOrder.mockReturnValue(
      of({
        id: 44,
        publicCode: 'WEB-44',
        customerId: 7,
        customer: { id: 7, fullName: 'Ada Lovelace' },
        status: 'CONFIRMADO',
        items: [
          { skuId: 501, quantity: 2, estimatedPrice: null },
          { skuId: 502, quantity: 1, estimatedPrice: '9.25' }
        ]
      })
    );

    await component.onOrderSelectionChange(44);

    expect(apiMock.getOrder).toHaveBeenCalledWith(44);
    expect(component.selectedOrderPreview?.id).toBe(44);
    expect(component.saleForm.customerId).toBe(7);
    expect(component.saleForm.items).toEqual([
      { skuId: 501, quantity: 2, unitPrice: 12.5, discount: 0 },
      { skuId: 502, quantity: 1, unitPrice: 9.25, discount: 0 }
    ]);
    expect(component.actionMessage).toBe('Items del pedido #44 cargados en el formulario.');
  });
});
