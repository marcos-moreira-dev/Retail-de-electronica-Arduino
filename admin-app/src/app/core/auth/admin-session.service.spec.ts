import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AdminApiService } from '../api/admin-api.service';
import { AdminCurrentUser } from '../api/admin-api.models';

import { AdminSessionService } from './admin-session.service';

function buildCurrentUser(roleName: 'ADMIN' | 'VENDEDOR' | 'BODEGA' = 'ADMIN'): AdminCurrentUser {
  return {
    id: 1,
    roleId: 1,
    role: {
      id: 1,
      name: roleName
    },
    name: 'Admin Demo',
    username: 'admin',
    active: true,
    createdAt: '2026-03-08T00:00:00.000Z',
    updatedAt: '2026-03-08T00:00:00.000Z'
  };
}

describe('AdminSessionService', () => {
  let apiMock: {
    getMe: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  function configureTestingModule(): AdminSessionService {
    TestBed.configureTestingModule({
      providers: [
        AdminSessionService,
        {
          provide: AdminApiService,
          useValue: apiMock
        }
      ]
    });

    return TestBed.inject(AdminSessionService);
  }

  beforeEach(() => {
    apiMock = {
      getMe: vi.fn(),
      login: vi.fn(),
      logout: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('marca la sesion como inicializada cuando el backend responde 401 y no hay cookie activa', async () => {
    apiMock.getMe.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: {
              ok: false,
              errorCode: 'AUTH_MISSING',
              message: 'No autenticado',
              path: '/api/v1/auth/me',
              timestamp: '2026-03-08T00:00:00.000Z',
              requestId: 'req-auth-missing'
            }
          })
      )
    );
    const service = configureTestingModule();

    await service.bootstrap();

    expect(apiMock.getMe).toHaveBeenCalledTimes(1);
    expect(service.initialized()).toBe(true);
    expect(service.isAuthenticated()).toBe(false);
    expect(service.errorMessage()).toBeNull();
  });

  it('recupera el usuario si la cookie backend sigue vigente', async () => {
    apiMock.getMe.mockReturnValue(of(buildCurrentUser('ADMIN')));

    const service = configureTestingModule();

    await service.bootstrap();

    expect(apiMock.getMe).toHaveBeenCalledTimes(1);
    expect(service.accessToken()).toBeNull();
    expect(service.isAuthenticated()).toBe(true);
    expect(service.roleName()).toBe('ADMIN');
    expect(service.displayName()).toBe('Admin Demo');
  });

  it('limpia la sesion si la cookie ya no sirve', async () => {
    apiMock.getMe.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: {
              ok: false,
              errorCode: 'AUTH_EXPIRED',
              message: 'Sesion expirada',
              path: '/api/v1/auth/me',
              timestamp: '2026-03-08T00:00:00.000Z',
              requestId: 'req-auth-expired'
            }
          })
      )
    );

    const service = configureTestingModule();

    await service.bootstrap();

    expect(service.accessToken()).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.initialized()).toBe(true);
    expect(service.errorMessage()).toBeNull();
  });

  it('guarda token y usuario al iniciar sesion correctamente', async () => {
    const currentUser = buildCurrentUser('VENDEDOR');
    apiMock.login.mockReturnValue(
      of({
        accessToken: 'jwt-nuevo',
        user: {
          id: 1,
          name: 'Admin Demo',
          username: 'admin',
          role: 'VENDEDOR',
          active: true
        }
      })
    );
    apiMock.getMe.mockReturnValue(of(currentUser));

    const service = configureTestingModule();

    await service.login({
      username: 'admin',
      password: 'admin123'
    });

    expect(apiMock.login).toHaveBeenCalledTimes(1);
    expect(apiMock.getMe).toHaveBeenCalledTimes(1);
    expect(service.accessToken()).toBeNull();
    expect(service.user()).toEqual(currentUser);
    expect(service.hasAnyRole(['ADMIN', 'VENDEDOR'])).toBe(true);
  });

  it('revierte la sesion si el login falla', async () => {
    apiMock.login.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: {
              ok: false,
              errorCode: 'AUTH_INVALID',
              message: 'Credenciales invalidas',
              path: '/api/v1/auth/login',
              timestamp: '2026-03-08T00:00:00.000Z',
              requestId: 'req-auth-invalid'
            }
          })
      )
    );

    const service = configureTestingModule();

    await expect(
      service.login({
        username: 'admin',
        password: 'bad-password'
      })
    ).rejects.toBeInstanceOf(HttpErrorResponse);

    expect(service.accessToken()).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.initialized()).toBe(true);
    expect(service.errorMessage()).toBe('Credenciales invalidas');
  });

  it('logout limpia token de memoria, usuario y estado autenticado', async () => {
    apiMock.getMe.mockReturnValue(of(buildCurrentUser()));

    const service = configureTestingModule();
    await service.bootstrap();

    service.logout();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.accessToken()).toBeNull();
    expect(service.user()).toBeNull();
  });

  it('logoutEverywhere intenta revocar la sesion remota y luego limpia el navegador', async () => {
    apiMock.getMe.mockReturnValue(of(buildCurrentUser()));
    apiMock.logout.mockReturnValue(of({ revoked: true }));

    const service = configureTestingModule();
    await service.bootstrap();

    await service.logoutEverywhere();

    expect(apiMock.logout).toHaveBeenCalledTimes(1);
    expect(service.isAuthenticated()).toBe(false);
  });
});
