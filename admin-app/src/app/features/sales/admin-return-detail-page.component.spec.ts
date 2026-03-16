import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';

import { AdminReturnDetailPageComponent } from './admin-return-detail-page.component';

describe('AdminReturnDetailPageComponent', () => {
  let apiMock: {
    getReturn: ReturnType<typeof vi.fn>;
  };

  async function createComponent(returnId = '15', saleId = '9') {
    await TestBed.configureTestingModule({
      imports: [AdminReturnDetailPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AdminApiService,
          useValue: apiMock
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => {
                  if (key === 'returnId') {
                    return returnId;
                  }

                  if (key === 'saleId') {
                    return saleId;
                  }

                  return null;
                }
              }
            }
          }
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AdminReturnDetailPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      getReturn: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('bloquea carga cuando el id de devolucion es invalido', async () => {
    const component = await createComponent('0', '9');

    await component.ngOnInit();

    expect(apiMock.getReturn).not.toHaveBeenCalled();
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('El id de la devolucion no es valido.');
  });

  it('carga devolucion y calcula unidades devueltas', async () => {
    const component = await createComponent('15', '9');
    apiMock.getReturn.mockReturnValue(
      of({
        id: 15,
        saleId: 9,
        createdById: 1,
        reasonCode: 'FALLA_TECNICA',
        reason: 'No encendio',
        createdAt: '2026-03-08T00:00:00.000Z',
        createdBy: {
          id: 1,
          name: 'Admin',
          username: 'admin',
          role: {
            id: 1,
            name: 'ADMIN'
          }
        },
        sale: {
          id: 9,
          status: 'CERRADA'
        },
        items: [
          {
            id: 1,
            skuId: 101,
            quantity: 1,
            condition: 'DEFECTUOSO',
            sku: {
              id: 101,
              skuCode: 'UNO-R3',
              product: {
                id: 5,
                name: 'Arduino Uno',
                category: {
                  id: 2,
                  name: 'Controladores'
                }
              }
            }
          },
          {
            id: 2,
            skuId: 102,
            quantity: 2,
            condition: 'USADO',
            sku: {
              id: 102,
              skuCode: 'CABLE-USB',
              product: {
                id: 6,
                name: 'Cable USB',
                category: {
                  id: 3,
                  name: 'Accesorios'
                }
              }
            }
          }
        ],
        movements: [
          {
            id: 90,
            type: 'DEVOLUCION',
            skuId: 101,
            quantity: 1,
            reasonCode: 'DEVOLUCION_CLIENTE',
            reason: 'Reingreso'
          }
        ]
      })
    );

    await component.ngOnInit();

    expect(apiMock.getReturn).toHaveBeenCalledWith(15);
    expect(component.errorMessage).toBeNull();
    expect(component.productReturn?.id).toBe(15);
    expect(component.returnedUnits()).toBe(3);
    expect(component.saleBackLink()).toEqual(['/ventas', 9]);
  });

  it('usa el saleId de ruta como enlace de retorno si aun no existe detalle cargado', async () => {
    const component = await createComponent('nan', '22');

    expect(component.saleBackLink()).toEqual(['/ventas', 22]);
  });
});
