/*
 * Low-level API client for the public storefront endpoints. It is intentionally small: build URL, fetch, validate envelope, return typed data.
 */

import { getStorefrontApiBaseUrl } from '../app-urls';
import { PRODUCT_PAGE_SIZE, type ApiEnvelope, type ApiPaginatedResponse, type ApiStorefrontProductListItem } from './catalog.types';

/*
 * Reads the backend envelope used across this project.
 * The landing deliberately validates the envelope shape here so pages/components can work
 * with plain data instead of repeating transport concerns.
 */
export async function fetchEnvelope<T>(
  path: string,
  query?: Record<string, string | number | undefined>
): Promise<T> {
  const apiBaseUrl = getStorefrontApiBaseUrl();
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') {
      continue;
    }

    search.set(key, String(value));
  }

  const url = `${apiBaseUrl}${path}${search.size > 0 ? `?${search.toString()}` : ''}`;
  const response = await fetch(url, {
    headers: {
      accept: 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} al leer ${path}`);
  }

  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!payload.ok) {
    throw new Error(payload.message || `Respuesta invalida al leer ${path}`);
  }

  return payload.data;
}

export async function fetchAllApiProducts(): Promise<ApiStorefrontProductListItem[]> {
  /*
   * The storefront API is paginated, but the landing wants a single flat array to simplify
   * slicing/filtering in the UI layer. We iterate all pages once here and hide that complexity.
   */
  let page = 1;
  let totalPages = 1;
  const items: ApiStorefrontProductListItem[] = [];

  while (page <= totalPages) {
    const response = await fetchEnvelope<ApiPaginatedResponse<ApiStorefrontProductListItem>>('/storefront/products', {
      page,
      size: PRODUCT_PAGE_SIZE
    });

    items.push(...response.items);
    totalPages = response.totalPages;
    page += 1;
  }

  return items;
}
