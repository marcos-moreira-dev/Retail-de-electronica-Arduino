import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { vi } from 'vitest';

import { AdminSessionService } from '../../core/auth/admin-session.service';

import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  let sessionMock: {
    login: ReturnType<typeof vi.fn>;
  };
  let routerMock: {
    navigateByUrl: ReturnType<typeof vi.fn>;
  };
  let activatedRouteMock: {
    snapshot: {
      queryParamMap: ReturnType<typeof convertToParamMap>;
    };
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        {
          provide: AdminSessionService,
          useValue: sessionMock
        },
        {
          provide: Router,
          useValue: routerMock
        },
        {
          provide: ActivatedRoute,
          useValue: activatedRouteMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(LoginPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    sessionMock = {
      login: vi.fn()
    };
    routerMock = {
      navigateByUrl: vi.fn()
    };
    activatedRouteMock = {
      snapshot: {
        queryParamMap: convertToParamMap({})
      }
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('no intenta login cuando el formulario es invalido', async () => {
    const component = await createComponent();
    component.form.setValue({
      username: 'ad',
      password: '123'
    });

    await component.submit();

    expect(sessionMock.login).not.toHaveBeenCalled();
    expect(component.form.controls.username.touched).toBe(true);
    expect(component.form.controls.password.touched).toBe(true);
  });

  it('inicia sesion y navega al dashboard cuando las credenciales son validas', async () => {
    const component = await createComponent();
    sessionMock.login.mockResolvedValue(undefined);
    routerMock.navigateByUrl.mockResolvedValue(true);
    component.form.setValue({
      username: 'admin',
      password: 'admin123'
    });

    await component.submit();

    expect(sessionMock.login).toHaveBeenCalledWith({
      username: 'admin',
      password: 'admin123'
    });
    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/dashboard');
    expect(component.errorMessage).toBeNull();
    expect(component.submitting).toBe(false);
  });

  it('redirige al returnUrl valido despues del login exitoso', async () => {
    activatedRouteMock.snapshot.queryParamMap = convertToParamMap({
      returnUrl: '/ventas/42?tab=shipping'
    });

    const component = await createComponent();
    sessionMock.login.mockResolvedValue(undefined);
    routerMock.navigateByUrl.mockResolvedValue(true);
    component.form.setValue({
      username: 'admin',
      password: 'admin123'
    });

    await component.submit();

    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/ventas/42?tab=shipping');
  });

  it('ignora returnUrl externos y vuelve al dashboard', async () => {
    activatedRouteMock.snapshot.queryParamMap = convertToParamMap({
      returnUrl: 'https://evil.example.com/steal-session'
    });

    const component = await createComponent();
    sessionMock.login.mockResolvedValue(undefined);
    routerMock.navigateByUrl.mockResolvedValue(true);
    component.form.setValue({
      username: 'admin',
      password: 'admin123'
    });

    await component.submit();

    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/dashboard');
  });

  it('muestra error si el login falla', async () => {
    const component = await createComponent();
    sessionMock.login.mockRejectedValue(new Error('credenciales invalidas'));
    component.form.setValue({
      username: 'admin',
      password: 'badpass'
    });

    await component.submit();

    expect(routerMock.navigateByUrl).not.toHaveBeenCalled();
    expect(component.errorMessage).toBe('credenciales invalidas');
    expect(component.submitting).toBe(false);
  });
});
