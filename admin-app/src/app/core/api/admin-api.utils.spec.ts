import { HttpErrorResponse } from '@angular/common/http';

import { resolveAdminApiErrorMessage } from './admin-api.utils';

describe('admin-api.utils', () => {
  it('traduce un backend caido a un mensaje operativo', () => {
    const error = new HttpErrorResponse({
      status: 0,
      statusText: 'Unknown Error',
    });

    expect(resolveAdminApiErrorMessage(error)).toBe(
      'No pudimos conectarnos al sistema. Revisa tu conexion e intentalo de nuevo.',
    );
  });

  it('evita exponer el mensaje tecnico crudo cuando la API devuelve 500', () => {
    const error = new HttpErrorResponse({
      status: 500,
      statusText: 'Internal Server Error',
      url: 'http://localhost:4201/api/v1/auth/login',
    });

    expect(resolveAdminApiErrorMessage(error)).toBe(
      'No pudimos completar la accion en este momento. Vuelve a intentarlo.',
    );
  });

  it('respeta el mensaje funcional del backend cuando llega en envelope', () => {
    const error = new HttpErrorResponse({
      status: 503,
      error: {
        ok: false,
        message: 'La base de datos no esta disponible.',
      },
    });

    expect(resolveAdminApiErrorMessage(error)).toBe(
      'La base de datos no esta disponible.',
    );
  });
});
