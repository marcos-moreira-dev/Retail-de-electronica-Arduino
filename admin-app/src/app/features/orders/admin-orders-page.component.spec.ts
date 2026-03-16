import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminSessionService } from '../../core/auth/admin-session.service';

import { AdminOrdersPageComponent } from './admin-orders-page.component';

describe('AdminOrdersPageComponent', () => {
  let apiMock: {
    createOrder: ReturnType<typeof vi.fn>;
    listOrders: ReturnType<typeof vi.fn>;
    listCustomers: ReturnType<typeof vi.fn>;
    listSkus: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminOrdersPageComponent],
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

    return TestBed.createComponent(AdminOrdersPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      createOrder: vi.fn(),
      listOrders: vi.fn(),
      listCustomers: vi.fn(),
      listSkus: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('bloquea SKU duplicado antes de crear un pedido', async () => {
    const component = await createComponent();

    component.orderForm = {
      customerId: null,
      channel: 'WHATSAPP',
      notes: '',
      items: [
        { skuId: 10, quantity: 1, estimatedPrice: null },
        { skuId: 10, quantity: 2, estimatedPrice: 4.5 }
      ]
    };

    await component.saveOrder();

    expect(component.actionMessage).toBe(
      'El SKU 10 esta repetido. Combina cantidades antes de guardar el pedido.'
    );
    expect(apiMock.createOrder).not.toHaveBeenCalled();
  });

  it('crea pedido e items en una sola mutacion cuando el formulario es valido', async () => {
    const component = await createComponent();
    apiMock.createOrder.mockReturnValue(
      of({
        id: 25
      })
    );
    apiMock.listOrders.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );

    component.orderForm = {
      customerId: null,
      channel: 'MOSTRADOR',
      notes: '  pedido manual  ',
      items: [
        { skuId: 101, quantity: 1, estimatedPrice: 2.5 },
        { skuId: 102, quantity: 3, estimatedPrice: null }
      ]
    };

    await component.saveOrder();

    expect(apiMock.createOrder).toHaveBeenCalledWith({
      customerId: undefined,
      channel: 'MOSTRADOR',
      notes: 'pedido manual',
      items: [
        { skuId: 101, quantity: 1, estimatedPrice: 2.5 },
        { skuId: 102, quantity: 3, estimatedPrice: undefined }
      ]
    }, {
      idempotencyKey: expect.stringContaining('order-create:')
    });
    expect(component.actionMessage).toBe('Pedido #25 creado correctamente en BORRADOR.');
    expect(component.orderForm.items).toHaveLength(1);
    expect(component.orderForm.items[0]).toEqual({
      skuId: null,
      quantity: 1,
      estimatedPrice: null
    });
  });
});
