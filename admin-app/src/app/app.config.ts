import {
  APP_INITIALIZER,
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { adminAuthInterceptor } from './core/auth/admin-auth.interceptor';
import { AdminSessionService } from './core/auth/admin-session.service';
import { routes } from './app.routes';

function initializeAdminSession(session: AdminSessionService) {
  return () => session.bootstrap();
}

export const appConfig: ApplicationConfig = {
  providers: [
    /**
     * Fuerza el scheduler clasico basado en Zone para que las pantallas que actualizan estado
     * imperativamente tras `await` disparen render sin depender de señales auxiliares.
     */
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([adminAuthInterceptor])),
    {
      provide: APP_INITIALIZER,
      multi: true,
      useFactory: initializeAdminSession,
      deps: [AdminSessionService]
    },
    provideRouter(routes)
  ]
};
