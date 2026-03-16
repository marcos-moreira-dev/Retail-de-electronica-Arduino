import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, convertToParamMap, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { AdminSessionService } from './admin-session.service';
import {
  adminAuthGuard,
  adminGuestGuard,
  adminRoleChildGuard,
  adminRoleGuard
} from './admin-auth.guard';

@Component({
  template: ''
})
class DummyComponent {}

describe('admin auth guards', () => {
  let router: Router;
  let sessionMock: {
    isAuthenticated: ReturnType<typeof vi.fn>;
    hasAnyRole: ReturnType<typeof vi.fn>;
  };

  function runGuard<T>(guard: Parameters<typeof TestBed.runInInjectionContext>[0]): T {
    return TestBed.runInInjectionContext(guard) as T;
  }

  function expectUrl(result: boolean | UrlTree, expectedUrl: string): void {
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe(expectedUrl);
  }

  beforeEach(() => {
    sessionMock = {
      isAuthenticated: vi.fn(() => false),
      hasAnyRole: vi.fn(() => false)
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: DummyComponent },
          { path: 'dashboard', component: DummyComponent },
          { path: 'ventas/:id', component: DummyComponent }
        ]),
        {
          provide: AdminSessionService,
          useValue: sessionMock
        }
      ]
    });

    router = TestBed.inject(Router);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('adminAuthGuard permite acceso si hay sesion autenticada', () => {
    sessionMock.isAuthenticated.mockReturnValue(true);

    const result = runGuard<boolean | UrlTree>(() => adminAuthGuard({} as never, {} as never));

    expect(result).toBe(true);
  });

  it('adminAuthGuard redirige a login si no hay sesion', () => {
    const result = runGuard<boolean | UrlTree>(() =>
      adminAuthGuard({} as never, { url: '/ventas/9' } as never)
    );

    expectUrl(result, '/login?returnUrl=%2Fventas%2F9');
  });

  it('adminGuestGuard redirige a dashboard si ya hay sesion', () => {
    sessionMock.isAuthenticated.mockReturnValue(true);

    const result = runGuard<boolean | UrlTree>(() =>
      adminGuestGuard(
        {
          queryParamMap: convertToParamMap({
            returnUrl: '/ventas/9'
          })
        } as never,
        {} as never
      )
    );

    expectUrl(result, '/ventas/9');
  });

  it('adminGuestGuard permite acceso libre si no hay sesion', () => {
    const result = runGuard<boolean | UrlTree>(() => adminGuestGuard({} as never, {} as never));

    expect(result).toBe(true);
  });

  it('adminGuestGuard descarta returnUrl invalido y vuelve al dashboard', () => {
    sessionMock.isAuthenticated.mockReturnValue(true);

    const result = runGuard<boolean | UrlTree>(() =>
      adminGuestGuard(
        {
          queryParamMap: convertToParamMap({
            returnUrl: 'https://evil.example.com/admin'
          })
        } as never,
        {} as never
      )
    );

    expectUrl(result, '/dashboard');
  });

  it('adminRoleGuard redirige a login si no hay sesion', () => {
    const result = runGuard<boolean | UrlTree>(() =>
      adminRoleGuard({ data: { roles: ['ADMIN'] } } as never, { url: '/reportes' } as never)
    );

    expectUrl(result, '/login?returnUrl=%2Freportes');
  });

  it('adminRoleGuard permite acceso si el rol esta autorizado', () => {
    sessionMock.isAuthenticated.mockReturnValue(true);
    sessionMock.hasAnyRole.mockReturnValue(true);

    const result = runGuard<boolean | UrlTree>(() =>
      adminRoleGuard({ data: { roles: ['ADMIN'] } } as never, {} as never)
    );

    expect(sessionMock.hasAnyRole).toHaveBeenCalledWith(['ADMIN']);
    expect(result).toBe(true);
  });

  it('adminRoleGuard redirige a dashboard si el rol no esta autorizado', () => {
    sessionMock.isAuthenticated.mockReturnValue(true);
    sessionMock.hasAnyRole.mockReturnValue(false);

    const result = runGuard<boolean | UrlTree>(() =>
      adminRoleGuard({ data: { roles: ['BODEGA'] } } as never, {} as never)
    );

    expectUrl(result, '/dashboard');
  });

  it('adminRoleChildGuard hereda la misma politica de acceso por roles', () => {
    sessionMock.isAuthenticated.mockReturnValue(true);
    sessionMock.hasAnyRole.mockReturnValue(true);

    const result = runGuard<boolean | UrlTree>(() =>
      adminRoleChildGuard({ data: { roles: ['VENDEDOR'] } } as never, { url: '/ventas/9' } as never)
    );

    expect(sessionMock.hasAnyRole).toHaveBeenCalledWith(['VENDEDOR']);
    expect(result).toBe(true);
  });
});
