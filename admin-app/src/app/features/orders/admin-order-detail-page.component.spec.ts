import { convertToParamMap, provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';

import { AdminOrderDetailPageComponent } from './admin-order-detail-page.component';

describe('AdminOrderDetailPageComponent', () => {
  let apiMock: {
    createOrderShipping: ReturnType<typeof vi.fn>;
    updateOrderShipping: ReturnType<typeof vi.fn>;
    getOrder: ReturnType<typeof vi.fn>;
    updateOrder: ReturnType<typeof vi.fn>;
    updateOrderStatus: ReturnType<typeof vi.fn>;
    addOrderItem: ReturnType<typeof vi.fn>;
    updateOrderItem: ReturnType<typeof vi.fn>;
    deleteOrderItem: ReturnType<typeof vi.fn>;
    listCustomers: ReturnType<typeof vi.fn>;
    listSkus: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminOrderDetailPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AdminApiService,
          useValue: apiMock
        },
        {
          provide: 'ActivatedRoute',
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: '1' })
            }
          }
        }
      ]
    })
      .overrideComponent(AdminOrderDetailPageComponent, {
        remove: {
          providers: []
        },
        add: {
          providers: []
        }
      })
      .compileComponents();

    return TestBed.createComponent(AdminOrderDetailPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      createOrderShipping: vi.fn(),
      updateOrderShipping: vi.fn(),
      getOrder: vi.fn(),
      updateOrder: vi.fn(),
      updateOrderStatus: vi.fn(),
      addOrderItem: vi.fn(),
      updateOrderItem: vi.fn(),
      deleteOrderItem: vi.fn(),
      listCustomers: vi.fn(),
      listSkus: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('exige direccion y contacto cuando el shipping es ENVIO', async () => {
    const component = await createComponent();
    component.order = {
      id: 1,
      status: 'CONFIRMADO',
      shipping: null
    };

    component.shippingForm = {
      type: 'ENVIO',
      status: 'PENDIENTE',
      address: '',
      reference: '',
      contact: ''
    };

    await component.saveShipping();

    expect(component.shippingMessage).toBe('Ingresa una direccion para ENVIO.');
    expect(component.shippingMessageTone).toBe('error');
    expect(apiMock.createOrderShipping).not.toHaveBeenCalled();

    component.shippingForm.address = 'Av. Siempre Viva';
    await component.saveShipping();

    expect(component.shippingMessage).toBe('Ingresa un contacto para ENVIO.');
    expect(component.shippingMessageTone).toBe('error');
    expect(apiMock.createOrderShipping).not.toHaveBeenCalled();
  });

  it('crea shipping y deja mensaje de exito cuando los datos son validos', async () => {
    const component = await createComponent();
    component.order = {
      id: 1,
      status: 'CONFIRMADO',
      customerId: null,
      channel: 'WHATSAPP',
      notes: null,
      items: [],
      shipping: null
    };
    component.shippingForm = {
      type: 'ENVIO',
      status: 'PENDIENTE',
      address: 'Av. Las Americas',
      reference: 'Oficina 4',
      contact: '0999999999'
    };
    apiMock.createOrderShipping.mockReturnValue(of({ id: 10 }));
    apiMock.getOrder.mockReturnValue(
      of({
        id: 1,
        customerId: null,
        channel: 'WHATSAPP',
        status: 'CONFIRMADO',
        notes: null,
        items: [],
        shipping: {
          type: 'ENVIO',
          status: 'PENDIENTE',
          address: 'Av. Las Americas',
          reference: 'Oficina 4',
          contact: '0999999999'
        }
      })
    );

    await component.saveShipping();

    expect(apiMock.createOrderShipping).toHaveBeenCalledWith(1, {
      type: 'ENVIO',
      address: 'Av. Las Americas',
      reference: 'Oficina 4',
      contact: '0999999999'
    }, {
      idempotencyKey: expect.stringContaining('order-shipping-create:')
    });
    expect(component.shippingMessage).toBe('Shipping actualizado correctamente.');
    expect(component.shippingMessageTone).toBe('success');
  });
});
