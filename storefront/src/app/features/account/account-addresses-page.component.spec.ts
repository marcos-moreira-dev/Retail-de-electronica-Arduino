import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { StorefrontCustomerAddress } from '../../core/api/storefront-api.models';
import { StorefrontApiService } from '../../core/api/storefront-api.service';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';

import { AccountAddressesPageComponent } from './account-addresses-page.component';

describe('AccountAddressesPageComponent', () => {
  let apiMock: {
    listAddresses: ReturnType<typeof vi.fn>;
    createAddress: ReturnType<typeof vi.fn>;
    updateAddress: ReturnType<typeof vi.fn>;
    setPreferredAddress: ReturnType<typeof vi.fn>;
    deleteAddress: ReturnType<typeof vi.fn>;
  };
  let sessionMock: {
    isAuthenticated: ReturnType<typeof vi.fn>;
    profile: ReturnType<typeof vi.fn>;
  };

  function addressResponse(overrides: Partial<StorefrontCustomerAddress> = {}): StorefrontCustomerAddress {
    return {
      id: 10,
      label: 'Casa',
      recipientName: 'Cliente Demo',
      phone: '0999999999',
      address: 'Quito Norte',
      reference: 'Puerta blanca',
      preferred: true,
      active: true,
      createdAt: '2026-03-01T10:00:00.000Z',
      updatedAt: '2026-03-01T10:00:00.000Z',
      ...overrides
    };
  }

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AccountAddressesPageComponent],
      providers: [
        {
          provide: StorefrontApiService,
          useValue: apiMock
        },
        {
          provide: StorefrontSessionService,
          useValue: sessionMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AccountAddressesPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listAddresses: vi.fn(),
      createAddress: vi.fn(),
      updateAddress: vi.fn(),
      setPreferredAddress: vi.fn(),
      deleteAddress: vi.fn()
    };
    sessionMock = {
      isAuthenticated: vi.fn(() => true),
      profile: vi.fn(() => ({
        customer: {
          fullName: 'Cliente Demo',
          phone: '0999999999',
          address: 'Quito Norte'
        },
        checkoutDefaults: {
          shippingReference: 'Puerta blanca'
        }
      }))
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('carga la libreta al iniciar', async () => {
    apiMock.listAddresses.mockReturnValue(of([addressResponse()]));
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.listAddresses).toHaveBeenCalledTimes(1);
    expect(component.addresses).toHaveLength(1);
    expect(component.errorMessage).toBeNull();
  });

  it('muestra error legible si falla la carga inicial', async () => {
    apiMock.listAddresses.mockReturnValue(throwError(() => new Error('No se pudo leer la libreta')));
    const component = await createComponent();

    await component.ngOnInit();

    expect(component.addresses).toEqual([]);
    expect(component.errorMessage).toBe('No se pudo leer la libreta');
  });

  it('crea una direccion con payload limpio y reinicia el draft', async () => {
    apiMock.listAddresses.mockReturnValue(of([])).mockReturnValueOnce(of([])).mockReturnValueOnce(of([addressResponse()]));
    apiMock.createAddress.mockReturnValue(of(addressResponse()));
    const component = await createComponent();
    await component.ngOnInit();
    component.draft = {
      label: ' Casa ',
      recipientName: ' Cliente Demo ',
      phone: ' 0999999999 ',
      address: ' Quito Norte ',
      reference: ' Puerta blanca ',
      preferred: true
    };

    await component.submit();

    expect(apiMock.createAddress).toHaveBeenCalledWith({
      label: 'Casa',
      recipientName: 'Cliente Demo',
      phone: '0999999999',
      address: 'Quito Norte',
      reference: 'Puerta blanca',
      preferred: true
    });
    expect(component.successMessage).toBe('Dirección creada.');
    expect(component.editingId).toBeNull();
    expect(component.draft.address).toBe('Quito Norte');
    expect(component.addresses).toHaveLength(1);
  });

  it('edita una direccion existente y propaga el update al backend', async () => {
    apiMock.listAddresses
      .mockReturnValueOnce(of([addressResponse()]))
      .mockReturnValueOnce(of([addressResponse({ label: 'Oficina', address: 'Centro' })]));
    apiMock.updateAddress.mockReturnValue(of(addressResponse({ label: 'Oficina', address: 'Centro' })));
    const component = await createComponent();
    await component.ngOnInit();
    component.edit(addressResponse());
    component.draft.label = ' Oficina ';
    component.draft.address = ' Centro ';

    await component.submit();

    expect(apiMock.updateAddress).toHaveBeenCalledWith(10, {
      label: 'Oficina',
      recipientName: 'Cliente Demo',
      phone: '0999999999',
      address: 'Centro',
      reference: 'Puerta blanca',
      preferred: true
    });
    expect(component.successMessage).toBe('Dirección actualizada.');
    expect(component.editingId).toBeNull();
  });

  it('permite marcar una direccion como preferida', async () => {
    apiMock.listAddresses
      .mockReturnValueOnce(of([addressResponse({ id: 10, preferred: false })]))
      .mockReturnValueOnce(of([addressResponse({ id: 10, preferred: true })]));
    apiMock.setPreferredAddress.mockReturnValue(of(addressResponse({ id: 10, preferred: true })));
    const component = await createComponent();
    await component.ngOnInit();

    await component.setPreferred(addressResponse({ id: 10, preferred: false }));

    expect(apiMock.setPreferredAddress).toHaveBeenCalledWith(10);
    expect(component.successMessage).toBe('Dirección preferida actualizada.');
    expect(component.addresses[0].preferred).toBe(true);
  });

  it('elimina una direccion y limpia edicion activa si corresponde', async () => {
    apiMock.listAddresses
      .mockReturnValueOnce(of([addressResponse()]))
      .mockReturnValueOnce(of([]));
    apiMock.deleteAddress.mockReturnValue(of(addressResponse()));
    const component = await createComponent();
    await component.ngOnInit();
    component.edit(addressResponse());

    await component.remove(addressResponse());

    expect(apiMock.deleteAddress).toHaveBeenCalledWith(10);
    expect(component.successMessage).toBe('Dirección eliminada.');
    expect(component.editingId).toBeNull();
    expect(component.draft.address).toBe('Quito Norte');
    expect(component.addresses).toEqual([]);
  });
});
