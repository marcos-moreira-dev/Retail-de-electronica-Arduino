/*
 * Central source of application URLs used by the landing. Keeping URLs here avoids scattering environment lookups across UI components.
 */

const DEFAULT_STOREFRONT_URL = 'http://localhost:4200';
const DEFAULT_ADMIN_URL = 'http://localhost:4201';
const DEFAULT_STOREFRONT_API_BASE_URL = 'http://localhost:3000/api/v1';

/*
 * Vite exposes PUBLIC_* variables to the Astro app at build/runtime.
 * We normalize here so components never have to care about trailing slashes.
 */
function normalizeUrl(value: string | undefined, fallback: string): string {
  const normalized = (value || fallback).trim() || fallback;
  return normalized.endsWith('/') ? normalized.slice(0, -1) : normalized;
}

/* Returns the buyer-facing storefront base URL used by CTAs in the landing. */
export function getStorefrontUrl(): string {
  return normalizeUrl(import.meta.env.PUBLIC_STOREFRONT_URL, DEFAULT_STOREFRONT_URL);
}

/* Returns the admin URL mainly for internal cross-app references. */
export function getAdminUrl(): string {
  return normalizeUrl(import.meta.env.PUBLIC_ADMIN_URL, DEFAULT_ADMIN_URL);
}

/*
 * Returns the backend base URL for the public catalog API.
 * We support two variable names to stay compatible with older config files.
 */
export function getStorefrontApiBaseUrl(): string {
  return normalizeUrl(
    import.meta.env.PUBLIC_STOREFRONT_API_BASE_URL ?? import.meta.env.PUBLIC_API_BASE_URL,
    DEFAULT_STOREFRONT_API_BASE_URL
  );
}
