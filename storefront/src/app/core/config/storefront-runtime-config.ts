import { DOCUMENT } from '@angular/common';
import { InjectionToken, inject } from '@angular/core';

export type StorefrontRuntimeConfig = {
  apiBaseUrl: string;
  googleClientId: string;
  googleAllowedOrigins: string[];
};

declare global {
  interface Window {
    __STOREFRONT_RUNTIME_CONFIG__?: Partial<StorefrontRuntimeConfig>;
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

function normalizeOrigins(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
}

function readRuntimeWindowConfig(document: Document): Partial<StorefrontRuntimeConfig> {
  const defaultView = document.defaultView;
  return defaultView?.__STOREFRONT_RUNTIME_CONFIG__ ?? {};
}

export const STOREFRONT_RUNTIME_CONFIG = new InjectionToken<StorefrontRuntimeConfig>(
  'STOREFRONT_RUNTIME_CONFIG',
  {
    providedIn: 'root',
    factory: () => {
      const document = inject(DOCUMENT);
      const runtimeWindowConfig = readRuntimeWindowConfig(document);

      return {
        apiBaseUrl: normalizeBaseUrl(
          runtimeWindowConfig.apiBaseUrl ?? readMetaContent(document, 'storefront-api-base')
        ),
        googleClientId:
          runtimeWindowConfig.googleClientId?.trim() ||
          readMetaContent(document, 'storefront-google-client-id'),
        googleAllowedOrigins: normalizeOrigins(runtimeWindowConfig.googleAllowedOrigins)
      };
    }
  }
);
