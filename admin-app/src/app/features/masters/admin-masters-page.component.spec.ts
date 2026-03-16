import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminSessionService } from '../../core/auth/admin-session.service';

import { AdminMastersPageComponent } from './admin-masters-page.component';

describe('AdminMastersPageComponent', () => {
  let apiMock: {
    listCustomers: ReturnType<typeof vi.fn>;
    listSuppliers: ReturnType<typeof vi.fn>;
    createCustomer: ReturnType<typeof vi.fn>;
    updateCustomer: ReturnType<typeof vi.fn>;
    setCustomerActive: ReturnType<typeof vi.fn>;
    createSupplier: ReturnType<typeof vi.fn>;
    updateSupplier: ReturnType<typeof vi.fn>;
    setSupplierActive: ReturnType<typeof vi.fn>;
  };

  async function createComponent(kind: 'customers' | 'suppliers' = 'customers') {
    await TestBed.configureTestingModule({
      imports: [AdminMastersPageComponent],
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
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: {
                kind
              }
            }
          }
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AdminMastersPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listCustomers: vi.fn(),
      listSuppliers: vi.fn(),
      createCustomer: vi.fn(),
      updateCustomer: vi.fn(),
      setCustomerActive: vi.fn(),
      createSupplier: vi.fn(),
      updateSupplier: vi.fn(),
      setSupplierActive: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('bloquea clientes con nombre demasiado corto', async () => {
    const component = await createComponent('customers');
    component.kind = 'customers';
    component.customerForm = {
      fullName: ' a ',
      phone: '',
      email: '',
      cedulaRuc: '',
      address: ''
    };

    await component.saveCustomer();

    expect(component.actionMessage).toBe(
      'El cliente necesita un nombre de al menos 2 caracteres.'
    );
    expect(apiMock.createCustomer).not.toHaveBeenCalled();
  });

  it('crea cliente con payload saneado y recarga listado', async () => {
    const component = await createComponent('customers');
    component.kind = 'customers';
    apiMock.createCustomer.mockReturnValue(of({ id: 30 }));
    apiMock.listCustomers.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );
    component.customerForm = {
      fullName: '  Ada Lovelace  ',
      phone: ' 0991234567 ',
      email: '  ada@example.com ',
      cedulaRuc: ' 0912345678 ',
      address: '  Quito norte '
    };

    await component.saveCustomer();

    expect(apiMock.createCustomer).toHaveBeenCalledWith({
      fullName: 'Ada Lovelace',
      phone: '0991234567',
      email: 'ada@example.com',
      cedulaRuc: '0912345678',
      address: 'Quito norte'
    });
    expect(component.actionMessage).toBe('Cliente creado correctamente.');
    expect(component.editingCustomerId).toBeNull();
    expect(component.customerForm).toEqual({
      fullName: '',
      phone: '',
      email: '',
      cedulaRuc: '',
      address: ''
    });
  });

  it('bloquea clientes con correo invalido antes de llamar al API', async () => {
    const component = await createComponent('customers');
    component.kind = 'customers';
    component.customerForm = {
      fullName: 'Ada Lovelace',
      phone: '',
      email: 'correo-invalido',
      cedulaRuc: '',
      address: ''
    };

    await component.saveCustomer();

    expect(component.actionMessage).toBe('El correo del cliente no tiene un formato valido.');
    expect(apiMock.createCustomer).not.toHaveBeenCalled();
  });

  it('bloquea clientes con cedula o RUC invalido', async () => {
    const component = await createComponent('customers');
    component.kind = 'customers';
    component.customerForm = {
      fullName: 'Ada Lovelace',
      phone: '',
      email: '',
      cedulaRuc: 'ABC123',
      address: ''
    };

    await component.saveCustomer();

    expect(component.actionMessage).toBe('La cedula o RUC debe tener 10 o 13 digitos.');
    expect(apiMock.createCustomer).not.toHaveBeenCalled();
  });

  it('actualiza proveedor en modo edicion', async () => {
    const component = await createComponent('suppliers');
    component.kind = 'suppliers';
    apiMock.updateSupplier.mockReturnValue(of({ id: 12 }));
    apiMock.listSuppliers.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );

    component.editSupplier({
      id: 12,
      name: 'Proveedor Base',
      phone: '042345678',
      email: 'ventas@base.com',
      address: 'Centro',
      active: true,
      createdAt: '2026-03-08T00:00:00.000Z',
      updatedAt: '2026-03-08T00:00:00.000Z'
    });
    component.supplierForm.name = '  Proveedor Electronica SA  ';
    component.supplierForm.phone = ' 042300000 ';
    component.supplierForm.email = '   ';
    component.supplierForm.address = '  Zona industrial ';

    await component.saveSupplier();

    expect(apiMock.updateSupplier).toHaveBeenCalledWith(12, {
      name: 'Proveedor Electronica SA',
      phone: '042300000',
      email: undefined,
      address: 'Zona industrial'
    });
    expect(component.actionMessage).toBe('Proveedor actualizado correctamente.');
  });

  it('bloquea proveedores con telefono invalido antes de guardar', async () => {
    const component = await createComponent('suppliers');
    component.kind = 'suppliers';
    component.supplierForm = {
      name: 'Maker Parts',
      phone: '12',
      email: '',
      address: ''
    };

    await component.saveSupplier();

    expect(component.actionMessage).toBe(
      'El telefono del proveedor debe contener entre 7 y 15 digitos.'
    );
    expect(apiMock.createSupplier).not.toHaveBeenCalled();
  });

  it('activa o desactiva proveedores desde el maestro', async () => {
    const component = await createComponent('suppliers');
    component.kind = 'suppliers';
    apiMock.setSupplierActive.mockReturnValue(of({ id: 9, active: true }));
    apiMock.listSuppliers.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );

    await component.toggleSupplierActive({
      id: 9,
      name: 'Maker Parts',
      phone: null,
      email: null,
      address: null,
      active: false,
      createdAt: '2026-03-08T00:00:00.000Z',
      updatedAt: '2026-03-08T00:00:00.000Z'
    });

    expect(apiMock.setSupplierActive).toHaveBeenCalledWith(9, true);
    expect(component.actionMessage).toBe('Estado operativo de proveedor actualizado.');
    expect(apiMock.listSuppliers).toHaveBeenCalledTimes(1);
  });
});
