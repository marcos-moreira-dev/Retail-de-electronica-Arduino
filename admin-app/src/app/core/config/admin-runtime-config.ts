import { DOCUMENT } from '@angular/common';
import { InjectionToken, inject } from '@angular/core';

export type AdminRuntimeConfig = {
  apiBaseUrl: string;
};

declare global {
  interface Window {
    __ADMIN_RUNTIME_CONFIG__?: Partial<AdminRuntimeConfig>;
  }
}

function readMetaContent(document: Document, name: string): string {
  return document.querySelector(`meta[name="${name}"]`)?.getAttribute('content')?.trim() ?? '';
}

function normalizeBaseUrl(value: string): string {
  const fallback = '/api/v1';
  const resolved = value.trim() || fallback;
  return resolved.endsWith('/') ? resolved.slice(0, -1) : resolved;
}

function readRuntimeWindowConfig(document: Document): Partial<AdminRuntimeConfig> {
  return document.defaultView?.__ADMIN_RUNTIME_CONFIG__ ?? {};
}

export const ADMIN_RUNTIME_CONFIG = new InjectionToken<AdminRuntimeConfig>(
  'ADMIN_RUNTIME_CONFIG',
  {
    providedIn: 'root',
    factory: () => {
      const document = inject(DOCUMENT);
      const runtimeWindowConfig = readRuntimeWindowConfig(document);

      return {
        apiBaseUrl: normalizeBaseUrl(
          runtimeWindowConfig.apiBaseUrl ?? readMetaContent(document, 'admin-api-base')
        )
      };
    }
  }
);
