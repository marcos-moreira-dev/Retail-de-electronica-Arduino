import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import {
  StorefrontCustomerProfileResponse,
  StorefrontCustomerSessionResponse
} from '../api/storefront-api.models';
import { StorefrontApiService } from '../api/storefront-api.service';
import { STOREFRONT_RUNTIME_CONFIG } from '../config/storefront-runtime-config';

import { StorefrontSessionService } from './storefront-session.service';

describe('StorefrontSessionService', () => {
  let apiMock: {
    getMe: ReturnType<typeof vi.fn>;
    loginWithGoogle: ReturnType<typeof vi.fn>;
    updateMe: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  function profileResponse(
    overrides: Partial<StorefrontCustomerProfileResponse> = {}
  ): StorefrontCustomerProfileResponse {
    return {
      account: {
        id: 7,
        provider: 'GOOGLE',
        email: 'cliente@example.com',
        emailVerified: true,
        avatarUrl: null
      },
      customer: {
        id: 18,
        fullName: 'Cliente Demo',
        email: 'cliente@example.com',
        phone: '0999999999',
        address: 'Quito'
      },
      checkoutDefaults: {
        contactPhone: '0999999999',
        contactEmail: 'cliente@example.com',
        shippingAddress: 'Quito',
        shippingReference: 'Casa azul',
        preferredAddressId: 10
      },
      ...overrides
    };
  }

  function sessionResponse(
    overrides: Partial<StorefrontCustomerSessionResponse> = {}
  ): StorefrontCustomerSessionResponse {
    return {
      accessToken: 'token-demo',
      ...profileResponse(),
      ...overrides
    };
  }

  beforeEach(() => {
    apiMock = {
      getMe: vi.fn(),
      loginWithGoogle: vi.fn(),
      updateMe: vi.fn(),
      logout: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        {
          provide: StorefrontApiService,
          useValue: apiMock
        },
        {
          provide: STOREFRONT_RUNTIME_CONFIG,
          useValue: {
            apiBaseUrl: '/api/v1',
            googleClientId: 'google-client-demo'
          }
        }
      ]
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('marca bootstrap completado cuando el backend responde 401 y no existe sesion cookie', async () => {
    apiMock.getMe.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: {
              ok: false,
              errorCode: 'AUTH_MISSING',
              message: 'No autenticado',
              path: '/api/v1/storefront/auth/me',
              timestamp: '2026-03-08T00:00:00.000Z',
              requestId: 'req-storefront-auth-missing'
            }
          })
      )
    );
    const service = TestBed.inject(StorefrontSessionService);

    await service.bootstrap();

    expect(apiMock.getMe).toHaveBeenCalledTimes(1);
    expect(service.initialized()).toBe(true);
    expect(service.isAuthenticated()).toBe(false);
    expect(service.accessToken()).toBeNull();
  });

  it('rehidrata la sesion desde la cookie backend durante bootstrap', async () => {
    apiMock.getMe.mockReturnValue(of(profileResponse()));
    const service = TestBed.inject(StorefrontSessionService);

    await service.bootstrap();

    expect(apiMock.getMe).toHaveBeenCalledTimes(1);
    expect(service.accessToken()).toBeNull();
    expect(service.profile()?.customer.fullName).toBe('Cliente Demo');
    expect(service.customerName()).toBe('Cliente Demo');
    expect(service.isAuthenticated()).toBe(true);
  });

  it('mantiene token en memoria y perfil despues de login con Google', async () => {
    apiMock.loginWithGoogle.mockReturnValue(of(sessionResponse()));
    const service = TestBed.inject(StorefrontSessionService);

    await service.loginWithGoogle('google-id-token');

    expect(apiMock.loginWithGoogle).toHaveBeenCalledWith({ idToken: 'google-id-token' });
    expect(service.accessToken()).toBeNull();
    expect(service.isAuthenticated()).toBe(true);
    expect(service.customerName()).toBe('Cliente Demo');
    expect(service.googleLoginConfigured()).toBe(true);
  });

  it('limpia la sesion si login con Google falla', async () => {
    apiMock.loginWithGoogle.mockReturnValue(throwError(() => new Error('Google rechazo el token')));
    const service = TestBed.inject(StorefrontSessionService);

    await expect(service.loginWithGoogle('bad-token')).rejects.toThrow('Google rechazo el token');

    expect(service.accessToken()).toBeNull();
    expect(service.profile()).toBeNull();
    expect(service.errorMessage()).toBe('Google rechazo el token');
  });

  it('actualiza el perfil en memoria sin perder la sesion', async () => {
    apiMock.loginWithGoogle.mockReturnValue(of(sessionResponse()));
    apiMock.updateMe.mockReturnValue(
      of(
        profileResponse({
          customer: {
            id: 18,
            fullName: 'Cliente Editado',
            email: 'cliente@example.com',
            phone: '0888888888',
            address: 'Guayaquil'
          }
        })
      )
    );
    const service = TestBed.inject(StorefrontSessionService);
    await service.loginWithGoogle('good-token');

    const updated = await service.updateProfile({
      fullName: 'Cliente Editado',
      phone: '0888888888',
      address: 'Guayaquil'
    });

    expect(apiMock.updateMe).toHaveBeenCalledWith({
      fullName: 'Cliente Editado',
      phone: '0888888888',
      address: 'Guayaquil'
    });
    expect(updated?.customer.fullName).toBe('Cliente Editado');
    expect(service.profile()?.customer.address).toBe('Guayaquil');
    expect(service.isAuthenticated()).toBe(true);
  });

  it('logout limpia token, perfil y estado autenticado', async () => {
    apiMock.loginWithGoogle.mockReturnValue(of(sessionResponse()));
    const service = TestBed.inject(StorefrontSessionService);
    await service.loginWithGoogle('good-token');

    service.logout();

    expect(service.accessToken()).toBeNull();
    expect(service.profile()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.initialized()).toBe(true);
  });

  it('logoutEverywhere revoca la sesion remota cuando todavia existe token local', async () => {
    apiMock.loginWithGoogle.mockReturnValue(of(sessionResponse()));
    apiMock.logout.mockReturnValue(of({ revoked: true }));
    const service = TestBed.inject(StorefrontSessionService);
    await service.loginWithGoogle('good-token');

    await service.logoutEverywhere();

    expect(apiMock.logout).toHaveBeenCalledTimes(1);
    expect(service.isAuthenticated()).toBe(false);
  });
});
