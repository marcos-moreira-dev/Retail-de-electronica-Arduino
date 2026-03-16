import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { vi } from 'vitest';

import { storefrontSessionChildGuard, storefrontSessionGuard } from './storefront-auth.guard';
import { StorefrontSessionService } from './storefront-session.service';

describe('storefrontSessionGuard', () => {
  let sessionMock: {
    isAuthenticated: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    sessionMock = {
      isAuthenticated: vi.fn(() => true)
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: StorefrontSessionService,
          useValue: sessionMock
        }
      ]
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('permite la navegacion cuando la sesion ya esta autenticada', () => {
    const result = TestBed.runInInjectionContext(() =>
      storefrontSessionGuard({} as never, { url: '/checkout' } as never)
    );

    expect(result).toBe(true);
  });

  it('redirige a /cuenta con returnUrl cuando falta autenticacion', () => {
    sessionMock.isAuthenticated.mockReturnValue(false);
    const router = TestBed.inject(Router);

    const result = TestBed.runInInjectionContext(
      () => storefrontSessionGuard({} as never, { url: '/ordenes/WEB-000001' } as never) as UrlTree
    );

    expect(router.serializeUrl(result)).toBe('/cuenta?returnUrl=%2Fordenes%2FWEB-000001');
  });

  it('canActivateChild reutiliza la misma politica de redireccion', () => {
    sessionMock.isAuthenticated.mockReturnValue(false);
    const router = TestBed.inject(Router);

    const result = TestBed.runInInjectionContext(
      () => storefrontSessionChildGuard({} as never, { url: '/carrito' } as never) as UrlTree
    );

    expect(router.serializeUrl(result)).toBe('/cuenta?returnUrl=%2Fcarrito');
  });
});
