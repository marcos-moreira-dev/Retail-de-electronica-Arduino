import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { AdminSessionService } from '../auth/admin-session.service';

import { AdminShellComponent } from './admin-shell.component';

@Component({
  template: ''
})
class DummyComponent {}

describe('AdminShellComponent', () => {
  let router: Router;
  let sessionMock: {
    displayName: ReturnType<typeof vi.fn>;
    roleName: ReturnType<typeof vi.fn>;
    hasAnyRole: ReturnType<typeof vi.fn>;
    logoutEverywhere: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AdminShellComponent],
        providers: [
          provideRouter([
            { path: 'dashboard', component: DummyComponent },
            { path: 'login', component: DummyComponent },
            { path: 'ventas', component: DummyComponent },
            { path: 'seguridad/usuarios', component: DummyComponent },
            { path: 'seguridad/roles', component: DummyComponent }
          ]),
        {
          provide: AdminSessionService,
          useValue: sessionMock
        }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    return TestBed.createComponent(AdminShellComponent);
  }

  beforeEach(() => {
    sessionMock = {
      displayName: vi.fn(() => 'Admin Demo'),
      roleName: vi.fn(() => 'ADMIN'),
      hasAnyRole: vi.fn((roles: string[]) => roles.includes('ADMIN')),
      logoutEverywhere: vi.fn(() => Promise.resolve())
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('muestra solo accesos permitidos para el rol autenticado', async () => {
    const fixture = await createComponent();
    const component = fixture.componentInstance as any;

    const groups = component.navGroups();

    expect(groups).toHaveLength(4);
    expect(groups[0].items.map((item: { label: string }) => item.label)).toEqual([
      'Dashboard',
      'Reportes',
      'Auditoria'
    ]);
    expect(groups[1].items.map((item: { label: string }) => item.label)).toContain('Ventas');
    expect(groups[2].items.map((item: { label: string }) => item.label)).toContain('Proveedores');
    expect(groups[3].items.map((item: { label: string }) => item.label)).toEqual(['Usuarios', 'Roles']);
  });

  it('usa el buscador global para navegar al mejor resultado visible', async () => {
    const fixture = await createComponent();
    const component = fixture.componentInstance as any;
    const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    component.searchQuery.set('usuarios acceso');
    component.submitSearch();

    expect(navigateByUrlSpy).toHaveBeenCalledWith('/seguridad/usuarios');
    expect(component.searchQuery()).toBe('');
  });

  it('logout limpia sesion remota y redirige a login', async () => {
    const fixture = await createComponent();
    const component = fixture.componentInstance as any;
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    await component.logout();

    expect(sessionMock.logoutEverywhere).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
