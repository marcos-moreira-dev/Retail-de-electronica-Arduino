import {
  APP_INITIALIZER,
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { storefrontAuthInterceptor } from './core/auth/storefront-auth.interceptor';
import { StorefrontSessionService } from './core/auth/storefront-session.service';
import { routes } from './app.routes';

function initializeStorefrontSession(session: StorefrontSessionService) {
  return () => session.bootstrap();
}

export const appConfig: ApplicationConfig = {
  providers: [
    /**
     * Mantiene el change detection basado en Zone para que las vistas del storefront que cargan
     * datos con `await` repinten de forma consistente sin depender de ticks externos.
     */
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([storefrontAuthInterceptor])),
    {
      provide: APP_INITIALIZER,
      multi: true,
      useFactory: initializeStorefrontSession,
      deps: [StorefrontSessionService]
    },
    provideRouter(routes)
  ]
};
