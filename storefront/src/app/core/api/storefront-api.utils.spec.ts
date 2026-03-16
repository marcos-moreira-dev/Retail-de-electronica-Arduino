import { HttpErrorResponse } from '@angular/common/http';

import { resolveApiErrorMessage } from './storefront-api.utils';

describe('storefront-api.utils', () => {
  it('traduce un backend caido a un mensaje operativo', () => {
    const error = new HttpErrorResponse({
      status: 0,
      statusText: 'Unknown Error',
    });

    expect(resolveApiErrorMessage(error)).toBe(
      'Parece que no tienes conexion. Revisa internet y vuelve a intentarlo.',
    );
  });

  it('evita exponer el mensaje tecnico crudo cuando la API devuelve 500', () => {
    const error = new HttpErrorResponse({
      status: 500,
      statusText: 'Internal Server Error',
      url: 'http://localhost:4200/api/v1/storefront/auth/google',
    });

    expect(resolveApiErrorMessage(error)).toBe(
      'No pudimos continuar con tu solicitud en este momento. Intenta nuevamente en unos minutos.',
    );
  });

  it('respeta el mensaje funcional del backend cuando llega en envelope', () => {
    const error = new HttpErrorResponse({
      status: 503,
      error: {
        ok: false,
        message: 'El acceso con Google no esta disponible en este momento.',
      },
    });

    expect(resolveApiErrorMessage(error)).toBe(
      'El acceso con Google no esta disponible en este momento.',
    );
  });
});
