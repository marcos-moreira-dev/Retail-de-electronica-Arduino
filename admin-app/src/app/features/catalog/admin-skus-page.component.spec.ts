import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminSessionService } from '../../core/auth/admin-session.service';

import { AdminSkusPageComponent } from './admin-skus-page.component';

describe('AdminSkusPageComponent', () => {
  let apiMock: {
    listSkus: ReturnType<typeof vi.fn>;
    listProducts: ReturnType<typeof vi.fn>;
    createSku: ReturnType<typeof vi.fn>;
    updateSku: ReturnType<typeof vi.fn>;
    setSkuActive: ReturnType<typeof vi.fn>;
    setSkuPublished: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminSkusPageComponent],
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

    return TestBed.createComponent(AdminSkusPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listSkus: vi.fn(),
      listProducts: vi.fn(),
      createSku: vi.fn(),
      updateSku: vi.fn(),
      setSkuActive: vi.fn(),
      setSkuPublished: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('bloquea SKU sin producto valido', async () => {
    const component = await createComponent();
    component.skuForm = {
      productId: null,
      skuCode: 'UNO-R3',
      brand: '',
      version: '',
      isOriginal: true,
      voltage: '',
      referencePrice: null,
      minStock: 0,
      published: false
    };

    await component.saveSku();

    expect(component.actionMessage).toBe('Selecciona un producto valido para el SKU.');
    expect(apiMock.createSku).not.toHaveBeenCalled();
  });

  it('crea SKU con payload saneado y recarga listado', async () => {
    const component = await createComponent();
    apiMock.createSku.mockReturnValue(of({ id: 88 }));
    apiMock.listSkus.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );
    component.skuForm = {
      productId: 5,
      skuCode: '  UNO-R3-STARTER  ',
      brand: ' Arduino ',
      version: ' R3 ',
      isOriginal: true,
      voltage: ' 5V ',
      referencePrice: 14.5,
      minStock: 3,
      published: true
    };

    await component.saveSku();

    expect(apiMock.createSku).toHaveBeenCalledWith({
      productId: 5,
      skuCode: 'UNO-R3-STARTER',
      brand: 'Arduino',
      version: 'R3',
      isOriginal: true,
      voltage: '5V',
      referencePrice: 14.5,
      minStock: 3,
      published: true
    });
    expect(component.actionMessage).toBe('SKU creado correctamente.');
    expect(component.editingSkuId).toBeNull();
    expect(component.skuForm).toEqual({
      productId: null,
      skuCode: '',
      brand: '',
      version: '',
      isOriginal: true,
      voltage: '',
      referencePrice: null,
      minStock: 0,
      published: false
    });
  });

  it('actualiza SKU existente en modo edicion', async () => {
    const component = await createComponent();
    apiMock.updateSku.mockReturnValue(of({ id: 77 }));
    apiMock.listSkus.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );

    component.editSku({
      id: 77,
      productId: 4,
      skuCode: 'ESP32-V1',
      brand: 'Maker',
      version: 'V1',
      isOriginal: false,
      voltage: '3.3V',
      referencePrice: '8.20',
      minStock: 2,
      active: true,
      published: true,
      createdAt: '2026-03-08T00:00:00.000Z',
      updatedAt: '2026-03-08T00:00:00.000Z',
      product: {
        id: 4,
        categoryId: 2,
        name: 'ESP32',
        description: null,
        active: true,
        published: true,
        category: {
          id: 2,
          name: 'Controladores',
          description: null,
          active: true,
          published: true
        }
      }
    });
    component.skuForm.productId = 9;
    component.skuForm.skuCode = '  ESP32-DEVKIT  ';
    component.skuForm.brand = '   ';
    component.skuForm.version = ' V2 ';
    component.skuForm.isOriginal = true;
    component.skuForm.voltage = '   ';
    component.skuForm.referencePrice = null;
    component.skuForm.minStock = 5;
    component.skuForm.published = false;

    await component.saveSku();

    expect(apiMock.updateSku).toHaveBeenCalledWith(77, {
      productId: 9,
      skuCode: 'ESP32-DEVKIT',
      brand: undefined,
      version: 'V2',
      isOriginal: true,
      voltage: undefined,
      referencePrice: undefined,
      minStock: 5,
      published: false
    });
    expect(component.actionMessage).toBe('SKU actualizado correctamente.');
  });
});
