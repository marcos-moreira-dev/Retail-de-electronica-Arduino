import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../../core/api/admin-api.service';
import { AdminSessionService } from '../../core/auth/admin-session.service';

import { AdminUsersPageComponent } from './admin-users-page.component';

describe('AdminUsersPageComponent', () => {
  let apiMock: {
    listUsers: ReturnType<typeof vi.fn>;
    listRoles: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
    updateUser: ReturnType<typeof vi.fn>;
    setUserActive: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminUsersPageComponent],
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

    return TestBed.createComponent(AdminUsersPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listUsers: vi.fn(),
      listRoles: vi.fn(),
      createUser: vi.fn(),
      updateUser: vi.fn(),
      setUserActive: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('carga roles y usuarios al iniciar', async () => {
    apiMock.listRoles.mockReturnValue(
      of([
        { id: 1, name: 'ADMIN', createdAt: '2026-03-01T00:00:00.000Z' },
        { id: 2, name: 'VENDEDOR', createdAt: '2026-03-01T00:00:00.000Z' }
      ])
    );
    apiMock.listUsers.mockReturnValue(
      of({
        items: [
          {
            id: 9,
            roleId: 1,
            role: { id: 1, name: 'ADMIN' },
            name: 'Admin Demo',
            username: 'admin.demo',
            active: true,
            createdAt: '2026-03-01T00:00:00.000Z',
            updatedAt: '2026-03-01T00:00:00.000Z'
          }
        ],
        page: 1,
        limit: 10,
        totalItems: 1,
        totalPages: 1
      })
    );
    const component = await createComponent();

    await component.ngOnInit();

    expect(apiMock.listRoles).toHaveBeenCalledTimes(1);
    expect(apiMock.listUsers).toHaveBeenCalledTimes(1);
    expect(component.roles).toHaveLength(2);
    expect(component.items[0].username).toBe('admin.demo');
  });

  it('crea usuarios con payload saneado y reinicia el formulario', async () => {
    apiMock.listRoles.mockReturnValue(of([{ id: 1, name: 'ADMIN', createdAt: '2026-03-01T00:00:00.000Z' }]));
    apiMock.listUsers.mockReturnValue(
      of({ items: [], page: 1, limit: 10, totalItems: 0, totalPages: 1 })
    );
    apiMock.createUser.mockReturnValue(of({ id: 15 }));
    const component = await createComponent();
    await component.ngOnInit();
    component.userForm = {
      roleId: 1,
      name: '  Admin Operativo  ',
      username: '  Admin.Operativo  ',
      password: '  clave123  ',
      active: true
    };

    await component.saveUser();

    expect(apiMock.createUser).toHaveBeenCalledWith({
      roleId: 1,
      name: 'Admin Operativo',
      username: 'admin.operativo',
      password: 'clave123',
      active: true
    });
    expect(component.actionMessage).toBe('Usuario creado correctamente.');
    expect(component.userForm).toEqual({
      roleId: null,
      name: '',
      username: '',
      password: '',
      active: true
    });
  });

  it('actualiza usuarios sin reenviar password vacia', async () => {
    apiMock.listRoles.mockReturnValue(of([{ id: 2, name: 'VENDEDOR', createdAt: '2026-03-01T00:00:00.000Z' }]));
    apiMock.listUsers.mockReturnValue(
      of({ items: [], page: 1, limit: 10, totalItems: 0, totalPages: 1 })
    );
    apiMock.updateUser.mockReturnValue(of({ id: 11 }));
    const component = await createComponent();
    await component.ngOnInit();
    component.editUser({
      id: 11,
      roleId: 2,
      role: { id: 2, name: 'VENDEDOR' },
      name: 'Vendedor Base',
      username: 'vendedor.base',
      active: true,
      createdAt: '2026-03-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z'
    });
    component.userForm.name = '  Vendedor Senior  ';
    component.userForm.username = '  vendedor.senior  ';
    component.userForm.password = '   ';

    await component.saveUser();

    expect(apiMock.updateUser).toHaveBeenCalledWith(11, {
      roleId: 2,
      name: 'Vendedor Senior',
      username: 'vendedor.senior',
      password: undefined,
      active: true
    });
    expect(component.actionMessage).toBe('Usuario actualizado correctamente.');
  });

  it('activa o desactiva usuarios desde la bandeja', async () => {
    apiMock.listRoles.mockReturnValue(of([{ id: 1, name: 'ADMIN', createdAt: '2026-03-01T00:00:00.000Z' }]));
    apiMock.listUsers.mockReturnValue(
      of({ items: [], page: 1, limit: 10, totalItems: 0, totalPages: 1 })
    );
    apiMock.setUserActive.mockReturnValue(of({ id: 10, active: false }));
    const component = await createComponent();
    await component.ngOnInit();

    await component.toggleUserActive({
      id: 10,
      roleId: 1,
      role: { id: 1, name: 'ADMIN' },
      name: 'Admin Demo',
      username: 'admin.demo',
      active: true,
      createdAt: '2026-03-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z'
    });

    expect(apiMock.setUserActive).toHaveBeenCalledWith(10, false);
    expect(component.actionMessage).toBe('Estado operativo del usuario actualizado.');
  });
});
