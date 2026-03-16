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

import { HomePageComponent } from './home-page.component';

describe('HomePageComponent', () => {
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
      productCount: 4,
      ...overrides
    };
  }

  function productResponse(
    overrides: Partial<StorefrontProductListItem> = {}
  ): StorefrontProductListItem {
    return {
      id: 15,
      name: 'Starter UNO Lab',
      description: 'Kit base para laboratorio',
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
      limit: 3,
      total: 1,
      totalPages: 1,
      ...overrides
    };
  }

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [HomePageComponent],
      providers: [
        provideRouter([]),
        {
          provide: StorefrontApiService,
          useValue: apiMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(HomePageComponent).componentInstance as any;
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

  it('carga categorias y destacados al iniciar', async () => {
    apiMock.listCategories.mockReturnValue(
      of([categoryResponse(), categoryResponse({ id: 2, name: 'Sensores' })])
    );
    apiMock.listProducts.mockReturnValue(of(productListResponse()));
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.listCategories).toHaveBeenCalledTimes(1);
    expect(apiMock.listProducts).toHaveBeenCalledWith({ page: 1, size: 3 });
    expect(component.categories).toHaveLength(2);
    expect(component.featuredProducts).toHaveLength(1);
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBeNull();
  });

  it('formatea precio, disponibilidad y assets con helpers consistentes', async () => {
    const component = await createComponent();
    const product = productResponse({
      name: 'ESP32 Dev Board',
      category: {
        id: 3,
        name: 'Placas'
      },
      availabilityStatus: 'LOW_STOCK'
    });

    expect(component.priceLabel(product)).toBe('$15.00 - 21.00');
    expect(component.availabilityLabel(product)).toBe('Stock limitado');
    expect(component.productCoverPath(product.name)).toBe(
      'storefront/public/images/products/esp32-dev-board/cover.webp'
    );
    expect(component.categoryCoverPath(product.category.name)).toBe(
      'storefront/public/images/categories/categoria-placas-cover.webp'
    );
  });

  it('devuelve precio por confirmar cuando el producto no tiene referencia', async () => {
    const component = await createComponent();

    expect(
      component.priceLabel(
        productResponse({
          minReferencePrice: null,
          maxReferencePrice: null
        })
      )
    ).toBe('Precio por confirmar');
  });

  it('muestra error legible cuando falla la carga inicial', async () => {
    apiMock.listCategories.mockReturnValue(
      throwError(() => new Error('No se pudo cargar la home del storefront.'))
    );
    apiMock.listProducts.mockReturnValue(of(productListResponse()));
    const component = await createComponent();

    await component.ngOnInit();

    expect(component.categories).toEqual([]);
    expect(component.featuredProducts).toEqual([]);
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('No se pudo cargar la home del storefront.');
  });
});
