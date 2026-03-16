import { HttpRequest, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { vi } from 'vitest';

import { adminAuthInterceptor } from './admin-auth.interceptor';
import { AdminSessionService } from './admin-session.service';

describe('adminAuthInterceptor', () => {
  let sessionMock: {
    accessToken: ReturnType<typeof vi.fn>;
    isAuthenticated: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    sessionMock = {
      accessToken: vi.fn(() => null),
      isAuthenticated: vi.fn(() => false)
    };

    TestBed.configureTestingModule({
      providers: [
        {
          provide: AdminSessionService,
          useValue: sessionMock
        }
      ]
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('agrega Authorization cuando existe token en sesion', async () => {
    sessionMock.accessToken.mockReturnValue('jwt-demo');
    let capturedAuthorizationHeader: string | null = null;

    await firstValueFrom(
      TestBed.runInInjectionContext(() =>
        adminAuthInterceptor(new HttpRequest('GET', '/api/v1/orders'), (request) => {
          capturedAuthorizationHeader = request.headers.get('Authorization');
          return of(new HttpResponse({ status: 200 }));
        })
      )
    );

    expect(capturedAuthorizationHeader).toBe('Bearer jwt-demo');
  });

  it('no agrega Authorization cuando no existe token', async () => {
    let hasAuthorizationHeader = true;

    await firstValueFrom(
      TestBed.runInInjectionContext(() =>
        adminAuthInterceptor(new HttpRequest('GET', '/api/v1/orders'), (request) => {
          hasAuthorizationHeader = request.headers.has('Authorization');
          return of(new HttpResponse({ status: 200 }));
        })
      )
    );

    expect(hasAuthorizationHeader).toBe(false);
  });
});
