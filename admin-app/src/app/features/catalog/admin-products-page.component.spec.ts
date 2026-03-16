import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminSessionService } from '../../core/auth/admin-session.service';

import { AdminProductsPageComponent } from './admin-products-page.component';

describe('AdminProductsPageComponent', () => {
  let apiMock: {
    listProducts: ReturnType<typeof vi.fn>;
    listCategories: ReturnType<typeof vi.fn>;
    createProduct: ReturnType<typeof vi.fn>;
    updateProduct: ReturnType<typeof vi.fn>;
    setProductActive: ReturnType<typeof vi.fn>;
    setProductPublished: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminProductsPageComponent],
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

    return TestBed.createComponent(AdminProductsPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listProducts: vi.fn(),
      listCategories: vi.fn(),
      createProduct: vi.fn(),
      updateProduct: vi.fn(),
      setProductActive: vi.fn(),
      setProductPublished: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('bloquea productos sin categoria valida', async () => {
    const component = await createComponent();
    component.productForm = {
      categoryId: null,
      name: 'Kit UNO',
      description: '',
      published: false
    };

    await component.saveProduct();

    expect(component.actionMessage).toBe('Selecciona una categoria valida para el producto.');
    expect(apiMock.createProduct).not.toHaveBeenCalled();
  });

  it('crea producto con payload saneado y recarga listado', async () => {
    const component = await createComponent();
    apiMock.createProduct.mockReturnValue(of({ id: 22 }));
    apiMock.listProducts.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );
    component.productForm = {
      categoryId: 3,
      name: '  Kit Arduino UNO  ',
      description: '  Entrada ideal para laboratorio  ',
      published: true
    };

    await component.saveProduct();

    expect(apiMock.createProduct).toHaveBeenCalledWith({
      categoryId: 3,
      name: 'Kit Arduino UNO',
      description: 'Entrada ideal para laboratorio',
      published: true
    });
    expect(component.actionMessage).toBe('Producto creado correctamente.');
    expect(component.editingProductId).toBeNull();
    expect(component.productForm).toEqual({
      categoryId: null,
      name: '',
      description: '',
      published: false
    });
  });

  it('actualiza un producto en modo edicion', async () => {
    const component = await createComponent();
    apiMock.updateProduct.mockReturnValue(of({ id: 15 }));
    apiMock.listProducts.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );

    component.editProduct({
      id: 15,
      categoryId: 2,
      name: 'Modulo ESP32',
      description: 'Base',
      active: true,
      published: true,
      createdAt: '2026-03-08T00:00:00.000Z',
      updatedAt: '2026-03-08T00:00:00.000Z',
      category: {
        id: 2,
        name: 'Controladores',
        description: null,
        active: true,
        published: true
      }
    });
    component.productForm.categoryId = 4;
    component.productForm.name = '  Modulo ESP32 DevKit  ';
    component.productForm.description = '   ';
    component.productForm.published = false;

    await component.saveProduct();

    expect(apiMock.updateProduct).toHaveBeenCalledWith(15, {
      categoryId: 4,
      name: 'Modulo ESP32 DevKit',
      description: undefined,
      published: false
    });
    expect(component.actionMessage).toBe('Producto actualizado correctamente.');
  });
});
