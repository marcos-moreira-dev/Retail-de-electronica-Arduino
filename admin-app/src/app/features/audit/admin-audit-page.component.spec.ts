import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';

import { AdminAuditPageComponent } from './admin-audit-page.component';

describe('AdminAuditPageComponent', () => {
  let apiMock: {
    listAuditLogs: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminAuditPageComponent],
      providers: [
        {
          provide: AdminApiService,
          useValue: apiMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AdminAuditPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listAuditLogs: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('aplica filtros saneados al consultar auditoria', async () => {
    const component = await createComponent();
    apiMock.listAuditLogs.mockReturnValue(
      of({
        items: [
          {
            id: 1,
            module: 'catalog',
            action: 'product.create',
            entityType: 'product',
            entityId: 10,
            summary: 'Producto creado',
            requestId: 'req-1',
            userId: 1,
            metadata: { name: 'Arduino Uno' },
            createdAt: '2026-03-08T00:00:00.000Z',
            user: {
              id: 1,
              name: 'Admin',
              username: 'admin',
              role: {
                id: 1,
                name: 'ADMIN'
              }
            }
          }
        ],
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1
      })
    );
    component.module = '  catalog ';
    component.action = ' product.create ';
    component.requestId = ' req-1 ';
    component.entityType = ' product ';
    component.from = '2026-03-01';
    component.to = '2026-03-08';
    component.userIdInput = 5;

    await component.applyFilters();

    expect(apiMock.listAuditLogs).toHaveBeenCalledWith({
      module: 'catalog',
      action: 'product.create',
      requestId: 'req-1',
      entityType: 'product',
      from: '2026-03-01',
      to: '2026-03-08',
      userId: 5,
      page: 1,
      size: 10,
      sort: 'createdAt',
      order: 'desc'
    });
    expect(component.items).toHaveLength(1);
    expect(component.total).toBe(1);
  });

  it('limpia filtros y recarga la primera pagina', async () => {
    const component = await createComponent();
    apiMock.listAuditLogs.mockReturnValue(
      of({
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
      })
    );
    component.module = 'catalog';
    component.action = 'product.create';
    component.requestId = 'req-1';
    component.entityType = 'product';
    component.from = '2026-03-01';
    component.to = '2026-03-08';
    component.userIdInput = 4;
    component.page = 3;

    await component.resetFilters();

    expect(component.module).toBe('');
    expect(component.action).toBe('');
    expect(component.requestId).toBe('');
    expect(component.entityType).toBe('');
    expect(component.from).toBe('');
    expect(component.to).toBe('');
    expect(component.userIdInput).toBeNull();
    expect(component.page).toBe(1);
    expect(apiMock.listAuditLogs).toHaveBeenCalledWith({
      module: undefined,
      action: undefined,
      requestId: undefined,
      entityType: undefined,
      from: undefined,
      to: undefined,
      userId: undefined,
      page: 1,
      size: 10,
      sort: 'createdAt',
      order: 'desc'
    });
  });

  it('muestra error cuando la consulta de auditoria falla', async () => {
    const component = await createComponent();
    apiMock.listAuditLogs.mockReturnValue(throwError(() => new Error('fallo auditoria')));

    await component.ngOnInit();

    expect(component.items).toEqual([]);
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('fallo auditoria');
  });
});
