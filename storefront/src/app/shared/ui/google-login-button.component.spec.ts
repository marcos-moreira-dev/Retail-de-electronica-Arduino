import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';

import { GoogleIdentityService } from '../../core/auth/google-identity.service';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';

import { GoogleLoginButtonComponent } from './google-login-button.component';

describe('GoogleLoginButtonComponent', () => {
  let googleIdentityMock: {
    renderButton: ReturnType<typeof vi.fn>;
  };
  let sessionMock: {
    googleLoginConfigured: ReturnType<typeof vi.fn>;
    loginWithGoogle: ReturnType<typeof vi.fn>;
  };

  async function createComponent(returnUrl: string | null = null) {
    await TestBed.configureTestingModule({
      imports: [GoogleLoginButtonComponent],
      providers: [
        provideRouter([]),
        {
          provide: GoogleIdentityService,
          useValue: googleIdentityMock
        },
        {
          provide: StorefrontSessionService,
          useValue: sessionMock
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(
                returnUrl
                  ? {
                      returnUrl
                    }
                  : {}
              )
            }
          }
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(GoogleLoginButtonComponent);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    return { fixture, component: fixture.componentInstance as any, router };
  }

  beforeEach(() => {
    googleIdentityMock = {
      renderButton: vi.fn()
    };
    sessionMock = {
      googleLoginConfigured: vi.fn(() => true),
      loginWithGoogle: vi.fn(() => Promise.resolve())
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('muestra mensaje si Google login no esta configurado', async () => {
    sessionMock.googleLoginConfigured.mockReturnValue(false);
    const { component } = await createComponent();

    await component.ngAfterViewInit();

    expect(googleIdentityMock.renderButton).not.toHaveBeenCalled();
    expect(component.message).toBe(
      'El acceso con Google no esta disponible en este momento. Intenta nuevamente mas tarde.',
    );
  });

  it('redirige al returnUrl despues de login exitoso', async () => {
    googleIdentityMock.renderButton.mockImplementation(
      async (_host: HTMLElement, callback: (credential: string) => void) => {
        callback('google-id-token');
      }
    );
    const { component, router } = await createComponent('/checkout');

    await component.ngAfterViewInit();
    await Promise.resolve();

    expect(sessionMock.loginWithGoogle).toHaveBeenCalledWith('google-id-token');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/checkout');
  });

  it('expone mensaje legible cuando login con Google falla', async () => {
    sessionMock.loginWithGoogle.mockRejectedValue(new Error('Google rechazo la credencial'));
    googleIdentityMock.renderButton.mockImplementation(
      async (_host: HTMLElement, callback: (credential: string) => void) => {
        callback('bad-token');
      }
    );
    const { component } = await createComponent('/checkout');

    await component.ngAfterViewInit();
    await Promise.resolve();

    expect(component.message).toBe('Google rechazo la credencial');
  });
});
