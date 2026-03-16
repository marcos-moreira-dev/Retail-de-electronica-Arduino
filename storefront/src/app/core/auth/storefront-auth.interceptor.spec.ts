import { HttpHeaders, HttpRequest, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { vi } from 'vitest';

import { storefrontAuthInterceptor } from './storefront-auth.interceptor';
import { StorefrontSessionService } from './storefront-session.service';

describe('storefrontAuthInterceptor', () => {
  let sessionMock: {
    accessToken: ReturnType<typeof vi.fn>;
    isAuthenticated: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    sessionMock = {
      accessToken: vi.fn(() => 'jwt-demo'),
      isAuthenticated: vi.fn(() => true)
    };

    TestBed.configureTestingModule({
      providers: [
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

  it('inyecta Authorization cuando existe access token', async () => {
    const request = new HttpRequest('GET', '/api/v1/storefront/cart');
    let forwardedRequest: unknown = null;
    const next = vi.fn((req: HttpRequest<unknown>) => {
      forwardedRequest = req;
      return of(new HttpResponse({ status: 200 }));
    });

    await firstValueFrom(
      TestBed.runInInjectionContext(() => storefrontAuthInterceptor(request, next))
    );
    if (!forwardedRequest) {
      throw new Error('No se capturo la request interceptada.');
    }
    const interceptedRequest = forwardedRequest as HttpRequest<unknown>;

    expect(next).toHaveBeenCalledTimes(1);
    expect(interceptedRequest.headers.get('Authorization')).toBe('Bearer jwt-demo');
  });

  it('respeta un Authorization existente y no lo sobreescribe', async () => {
    const request = new HttpRequest('GET', '/api/v1/storefront/cart', undefined, {
      headers: new HttpHeaders({
        Authorization: 'Bearer externo'
      })
    });
    let forwardedRequest: unknown = null;
    const next = vi.fn((req: HttpRequest<unknown>) => {
      forwardedRequest = req;
      return of(new HttpResponse({ status: 200 }));
    });

    await firstValueFrom(
      TestBed.runInInjectionContext(() => storefrontAuthInterceptor(request, next))
    );
    if (!forwardedRequest) {
      throw new Error('No se capturo la request interceptada.');
    }
    const interceptedRequest = forwardedRequest as HttpRequest<unknown>;

    expect(interceptedRequest.headers.get('Authorization')).toBe('Bearer externo');
  });

  it('deja la request intacta cuando no existe token de sesion', async () => {
    sessionMock.accessToken.mockReturnValue(null);
    const request = new HttpRequest('GET', '/api/v1/storefront/categories');
    let forwardedRequest: unknown = null;
    const next = vi.fn((req: HttpRequest<unknown>) => {
      forwardedRequest = req;
      return of(new HttpResponse({ status: 200 }));
    });

    await firstValueFrom(
      TestBed.runInInjectionContext(() => storefrontAuthInterceptor(request, next))
    );
    if (!forwardedRequest) {
      throw new Error('No se capturo la request interceptada.');
    }
    const interceptedRequest = forwardedRequest as HttpRequest<unknown>;

    expect(interceptedRequest.headers.has('Authorization')).toBe(false);
  });
});
