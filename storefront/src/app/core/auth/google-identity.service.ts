import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

import { STOREFRONT_RUNTIME_CONFIG } from '../config/storefront-runtime-config';

type GoogleCredentialResponse = {
  credential?: string;
  select_by?: string;
};

type GoogleAccountsIdApi = {
  initialize(config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'continue_with' | 'signin_with' | 'signup_with';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      locale?: string;
      logo_alignment?: 'left' | 'center';
      width?: number;
    }
  ): void;
  disableAutoSelect(): void;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsIdApi;
      };
    };
  }
}

@Injectable({ providedIn: 'root' })
/**
 * Encapsula la carga del SDK de Google Identity para que el resto del storefront no tenga que
 * conocer detalles del script externo. El servicio tambien evita cargar el SDK varias veces,
 * problema comun cuando distintos componentes intentan renderizar el boton en una SPA.
 */
export class GoogleIdentityService {
  private readonly document = inject(DOCUMENT);
  private readonly runtimeConfig = inject(STOREFRONT_RUNTIME_CONFIG);
  private loadPromise: Promise<GoogleAccountsIdApi> | null = null;

  async renderButton(
    container: HTMLElement,
    callback: (credential: string) => void,
    options?: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'continue_with' | 'signin_with' | 'signup_with';
    }
  ): Promise<void> {
    if (!this.runtimeConfig.googleClientId) {
      throw new Error('El acceso con Google no esta disponible en este momento.');
    }

    this.assertAllowedOrigin();

    const accountsApi = await this.load();

    accountsApi.initialize({
      client_id: this.runtimeConfig.googleClientId,
      callback: (response) => {
        if (response.credential) {
          callback(response.credential);
        }
      }
    });

    container.innerHTML = '';
    accountsApi.renderButton(container, {
      theme: options?.theme ?? 'outline',
      size: options?.size ?? 'large',
      text: options?.text ?? 'continue_with',
      shape: 'pill',
      locale: 'es',
      logo_alignment: 'left',
      width: Math.max(220, Math.min(340, container.clientWidth || 260))
    });
  }

  disableAutoSelect(): void {
    window.google?.accounts?.id?.disableAutoSelect();
  }

  /**
   * Evita intentar login desde un origen local no contemplado por la configuracion runtime. Esto
   * no reemplaza la consola de Google Cloud, pero si detecta una fuente comun de `origin_mismatch`:
   * correr el storefront en un host/puerto distinto al que el proyecto considera valido.
   */
  private assertAllowedOrigin(): void {
    const allowedOrigins = this.runtimeConfig.googleAllowedOrigins;
    if (allowedOrigins.length === 0) {
      return;
    }

    const currentOrigin = this.document.location?.origin?.trim() ?? '';
    if (allowedOrigins.includes(currentOrigin)) {
      return;
    }

    console.warn(
      '[storefront] Google login bloqueado: el origen actual no esta en googleAllowedOrigins.',
      {
        currentOrigin,
        allowedOrigins,
      },
    );

    throw new Error('El acceso con Google no esta disponible en este entorno.');
  }

  /**
   * Carga el SDK una sola vez y reutiliza la misma promesa mientras el script este pendiente. Si
   * la carga falla, limpia `loadPromise` para permitir un nuevo intento en vez de dejar el acceso
   * a Google permanentemente bloqueado hasta recargar toda la aplicacion.
   */
  private load(): Promise<GoogleAccountsIdApi> {
    const existingApi = window.google?.accounts?.id;
    if (existingApi) {
      return Promise.resolve(existingApi);
    }

    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = new Promise<GoogleAccountsIdApi>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        const api = window.google?.accounts?.id;
        if (api) {
          resolve(api);
          return;
        }

        this.loadPromise = null;
        reject(new Error('No pudimos habilitar el acceso con Google en esta pagina.'));
      };
      script.onerror = () => {
        this.loadPromise = null;
        reject(new Error('No pudimos cargar el acceso con Google.'));
      };
      document.head.appendChild(script);
    });

    return this.loadPromise;
  }
}
