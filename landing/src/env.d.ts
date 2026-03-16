/*
 * Astro/Vite environment typing for the landing project. This file teaches TypeScript which environment variables can exist at build time.
 */

/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_STOREFRONT_URL?: string;
  readonly PUBLIC_STOREFRONT_API_BASE_URL?: string;
  readonly PUBLIC_API_BASE_URL?: string;
}
