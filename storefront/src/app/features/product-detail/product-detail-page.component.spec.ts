import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { StorefrontApiService } from '../../core/api/storefront-api.service';
import { StorefrontCartStateService } from '../../core/cart/storefront-cart.state.service';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';

import { ProductDetailPageComponent } from './product-detail-page.component';

describe('ProductDetailPageComponent', () => {
  let apiMock: {
    getProduct: ReturnType<typeof vi.fn>;
  };
  let cartStateMock: {
    setItem: ReturnType<typeof vi.fn>;
  };
  let sessionMock: {
    isAuthenticated: ReturnType<typeof vi.fn>;
  };

  async function createComponent(productId = '15') {
    await TestBed.configureTestingModule({
      imports: [ProductDetailPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: StorefrontApiService,
          useValue: apiMock
        },
        {
          provide: StorefrontCartStateService,
          useValue: cartStateMock
        },
        {
          provide: StorefrontSessionService,
          useValue: sessionMock
        },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of({
              get: (key: string) => (key === 'id' ? productId : null)
            }),
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'id' ? productId : null)
              }
            }
          }
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(ProductDetailPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      getProduct: vi.fn()
    };
    cartStateMock = {
      setItem: vi.fn()
    };
    sessionMock = {
      isAuthenticated: vi.fn(() => true)
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('selecciona el primer SKU comprable al cargar el producto', async () => {
    const component = await createComponent();
    apiMock.getProduct.mockReturnValue(
      of({
        id: 15,
        name: 'Starter UNO Lab',
        description: 'Kit base',
        category: {
          id: 1,
          name: 'Kits'
        },
        skuCount: 2,
        minReferencePrice: '15.00',
        maxReferencePrice: '21.00',
        hasStock: true,
        availabilityStatus: 'IN_STOCK',
        skus: [
          {
            id: 101,
            skuCode: 'UNO-LAB-A',
            brand: 'Compat',
            version: 'A',
            isOriginal: false,
            voltage: '5V',
            referencePrice: '15.00',
            availabilityStatus: 'LOW_STOCK',
            canPurchase: false
          },
          {
            id: 102,
            skuCode: 'UNO-LAB-B',
            brand: 'Arduino',
            version: 'R3',
            isOriginal: true,
            voltage: '5V',
            referencePrice: '21.00',
            availabilityStatus: 'IN_STOCK',
            canPurchase: true
          }
        ]
      })
    );

    await component.ngOnInit();

    expect(apiMock.getProduct).toHaveBeenCalledWith(15);
    expect(component.selectedSku?.id).toBe(102);
    expect(component.productPriceLabel()).toBe('$15.00 - 21.00');
  });

  it('muestra error cuando la ruta no trae un id valido', async () => {
    const component = await createComponent('abc');

    await component.ngOnInit();

    expect(component.loading).toBe(false);
    expect(component.errorMessage).toContain('identificador del producto');
  });

  it('resume los metadatos del SKU seleccionado', async () => {
    const component = await createComponent();
    component.selectedSku = {
      id: 102,
      skuCode: 'UNO-LAB-B',
      brand: 'Arduino',
      version: 'R3',
      isOriginal: true,
      voltage: '5V',
      referencePrice: '21.00',
      availabilityStatus: 'IN_STOCK',
      canPurchase: true
    };

    expect(component.selectedSkuSummary()).toBe('Arduino | R3 | 5V');
  });

  it('vuelve al texto neutral cuando el SKU no tiene metadatos', async () => {
    const component = await createComponent();
    component.selectedSku = {
      id: 50,
      skuCode: 'GEN-1',
      brand: null,
      version: null,
      isOriginal: false,
      voltage: null,
      referencePrice: null,
      availabilityStatus: 'OUT_OF_STOCK',
      canPurchase: false
    };

    expect(component.selectedSkuSummary()).toBe(
      'Variante sin datos adicionales registrados.'
    );
  });
});
