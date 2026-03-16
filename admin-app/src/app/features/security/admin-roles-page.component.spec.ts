import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';

import { AdminRolesPageComponent } from './admin-roles-page.component';

describe('AdminRolesPageComponent', () => {
  let apiMock: {
    listRoles: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminRolesPageComponent],
      providers: [
        {
          provide: AdminApiService,
          useValue: apiMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AdminRolesPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listRoles: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('carga roles y expone una matriz de superficies consistente con la navegacion', async () => {
    apiMock.listRoles.mockReturnValue(
      of([
        { id: 1, name: 'ADMIN', createdAt: '2026-03-01T00:00:00.000Z' },
        { id: 2, name: 'VENDEDOR', createdAt: '2026-03-01T00:00:00.000Z' },
        { id: 3, name: 'BODEGA', createdAt: '2026-03-01T00:00:00.000Z' }
      ])
    );
    const component = await createComponent();

    await component.ngOnInit();

    expect(component.roles).toHaveLength(3);
    expect(component.surfaceCount('ADMIN')).toBeGreaterThan(component.surfaceCount('BODEGA'));
    expect(component.roleModules('ADMIN').some((group: { items: Array<{ label: string }> }) => group.items.some((item) => item.label === 'Usuarios'))).toBe(true);
    expect(component.roleSummary('VENDEDOR')).toContain('pedidos');
  });

  it('muestra error legible cuando falla la carga de roles', async () => {
    apiMock.listRoles.mockReturnValue(throwError(() => new Error('Seguridad no disponible')));
    const component = await createComponent();

    await component.ngOnInit();

    expect(component.roles).toEqual([]);
    expect(component.errorMessage).toBe('Seguridad no disponible');
  });
});
