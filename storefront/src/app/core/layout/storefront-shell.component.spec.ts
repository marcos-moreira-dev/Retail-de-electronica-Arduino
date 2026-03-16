import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { GoogleIdentityService } from '../auth/google-identity.service';
import { StorefrontSessionService } from '../auth/storefront-session.service';
import { StorefrontCartStateService } from '../cart/storefront-cart.state.service';

import { StorefrontShellComponent } from './storefront-shell.component';

@Component({
  template: ''
})
class DummyPageComponent {}

describe('StorefrontShellComponent', () => {
  let sessionMock: {
    isAuthenticated: ReturnType<typeof vi.fn>;
    customerName: ReturnType<typeof vi.fn>;
    loading: ReturnType<typeof vi.fn>;
    logoutEverywhere: ReturnType<typeof vi.fn>;
  };
  let cartStateMock: {
    totalItems: ReturnType<typeof vi.fn>;
  };
  let googleIdentityMock: {
    disableAutoSelect: ReturnType<typeof vi.fn>;
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [StorefrontShellComponent],
      providers: [
        provideRouter([{ path: '', component: DummyPageComponent }]),
        {
          provide: StorefrontSessionService,
          useValue: sessionMock
        },
        {
          provide: StorefrontCartStateService,
          useValue: cartStateMock
        },
        {
          provide: GoogleIdentityService,
          useValue: googleIdentityMock
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(StorefrontShellComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    sessionMock = {
      isAuthenticated: vi.fn(() => true),
      customerName: vi.fn(() => 'Cliente Demo'),
      loading: vi.fn(() => false),
      logoutEverywhere: vi.fn(() => Promise.resolve())
    };
    cartStateMock = {
      totalItems: vi.fn(() => 3)
    };
    googleIdentityMock = {
      disableAutoSelect: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('muestra datos de sesion autenticada y cantidad del carrito', async () => {
    const fixture = await createComponent();
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Cliente Demo');
    expect(text).toContain('3 productos');
    expect(text).toContain('Salir');
  });

  it('cierra sesion y desactiva auto select al salir', async () => {
    const fixture = await createComponent();

    await (fixture.componentInstance as any).logout();

    expect(googleIdentityMock.disableAutoSelect).toHaveBeenCalledTimes(1);
    expect(sessionMock.logoutEverywhere).toHaveBeenCalledTimes(1);
  });

  it('muestra CTA de login cuando no hay sesion y no esta cargando', async () => {
    sessionMock.isAuthenticated.mockReturnValue(false);
    sessionMock.loading.mockReturnValue(false);
    const fixture = await createComponent();
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Iniciar sesión');
    expect(text).not.toContain('Salir');
  });

  it('muestra estado de carga cuando la sesion aun se inicializa', async () => {
    sessionMock.isAuthenticated.mockReturnValue(false);
    sessionMock.loading.mockReturnValue(true);
    const fixture = await createComponent();
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Iniciando sesión...');
  });
});
