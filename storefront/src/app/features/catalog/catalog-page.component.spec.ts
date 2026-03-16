import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import {
  StorefrontCategorySummary,
  StorefrontProductListItem,
  StorefrontProductListResponse
} from '../../core/api/storefront-api.models';
import { StorefrontApiService } from '../../core/api/storefront-api.service';

import { CatalogPageComponent } from './catalog-page.component';

describe('CatalogPageComponent', () => {
  let apiMock: {
    listCategories: ReturnType<typeof vi.fn>;
    listProducts: ReturnType<typeof vi.fn>;
  };

  function categoryResponse(
    overrides: Partial<StorefrontCategorySummary> = {}
  ): StorefrontCategorySummary {
    return {
      id: 1,
      name: 'Kits Arduino',
      description: 'Kits base',
      productCount: 3,
      ...overrides
    };
  }

  function productResponse(
    overrides: Partial<StorefrontProductListItem> = {}
  ): StorefrontProductListItem {
    return {
      id: 15,
      name: 'Starter UNO Lab',
      description: 'Kit base',
      category: {
        id: 1,
        name: 'Kits Arduino'
      },
      skuCount: 2,
      minReferencePrice: '15.00',
      maxReferencePrice: '21.00',
      hasStock: true,
      availabilityStatus: 'IN_STOCK',
      ...overrides
    };
  }

  function productListResponse(
    overrides: Partial<StorefrontProductListResponse> = {}
  ): StorefrontProductListResponse {
    return {
      items: [productResponse()],
      page: 1,
      limit: 9,
      total: 1,
      totalPages: 1,
      ...overrides
    };
  }

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [CatalogPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: StorefrontApiService,
          useValue: apiMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(CatalogPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listCategories: vi.fn(),
      listProducts: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('carga categorias y primera pagina del catalogo al iniciar', async () => {
    apiMock.listCategories.mockReturnValue(of([categoryResponse()]));
    apiMock.listProducts.mockReturnValue(of(productListResponse({ totalPages: 2 })));
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.listCategories).toHaveBeenCalledTimes(1);
    expect(apiMock.listProducts).toHaveBeenCalledWith({
      q: undefined,
      categoryId: null,
      page: 1,
      size: 9
    });
    expect(component.categories).toHaveLength(1);
    expect(component.products).toHaveLength(1);
    expect(component.pagination.totalPages).toBe(2);
    expect(component.errorMessage).toBeNull();
  });

  it('aplica filtros saneados y reinicia la pagina', async () => {
    apiMock.listCategories.mockReturnValue(
      of([categoryResponse(), categoryResponse({ id: 4, name: 'Sensores' })])
    );
    apiMock.listProducts
      .mockReturnValueOnce(of(productListResponse({ page: 1, totalPages: 4 })))
      .mockReturnValueOnce(
        of(
          productListResponse({
            items: [productResponse({ id: 18, category: { id: 4, name: 'Sensores' } })],
            total: 1,
            totalPages: 1
          })
        )
      );
    const component = await createComponent();
    await component.ngOnInit();
    component.pagination.page = 3;
    component.searchTerm = '  sensor esp32  ';
    component.selectedCategoryId = 4;

    await component.applyFilters();

    expect(apiMock.listProducts).toHaveBeenNthCalledWith(2, {
      q: 'sensor esp32',
      categoryId: 4,
      page: 1,
      size: 9
    });
    expect(component.pagination.page).toBe(1);
    expect(component.products[0].id).toBe(18);
  });

  it('limpia filtros y vuelve a consultar la primera pagina', async () => {
    apiMock.listCategories.mockReturnValue(of([categoryResponse()]));
    apiMock.listProducts
      .mockReturnValueOnce(of(productListResponse({ page: 2, totalPages: 2 })))
      .mockReturnValueOnce(of(productListResponse({ page: 1, totalPages: 1 })));
    const component = await createComponent();
    await component.ngOnInit();
    component.searchTerm = 'arduino';
    component.selectedCategoryId = 1;
    component.pagination.page = 2;

    await component.resetFilters();

    expect(component.searchTerm).toBe('');
    expect(component.selectedCategoryId).toBeNull();
    expect(component.pagination.page).toBe(1);
    expect(apiMock.listProducts).toHaveBeenNthCalledWith(2, {
      q: undefined,
      categoryId: null,
      page: 1,
      size: 9
    });
  });

  it('muestra error legible cuando falla la carga del catalogo', async () => {
    apiMock.listCategories.mockReturnValue(of([categoryResponse()]));
    apiMock.listProducts.mockReturnValue(
      throwError(() => new Error('Catalogo storefront no disponible'))
    );
    const component = await createComponent();

    await component.ngOnInit();

    expect(component.products).toEqual([]);
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('Catalogo storefront no disponible');
  });
});
