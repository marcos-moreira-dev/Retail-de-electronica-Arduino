/*
 * Catalog orchestration layer for the landing. It decides when to call the backend API, when to fall back locally and what can be safely cached between requests.
 */

/*
 * This module is the data gateway used by Astro pages/components that need catalog
 * information. It hides whether data comes from the real backend API or from the
 * local fallback dataset so the UI layer can stay simple.
 */

import type { LandingLocale } from '../i18n/site';
import { fetchAllApiProducts, fetchEnvelope } from './catalog/catalog.api';
import {
  buildCatalogFromApiData,
  buildCatalogFromFallback,
  buildFallbackDetail,
  mapApiProductDetail
} from './catalog/catalog.mappers';
import { fallbackSourceMessage, normalizeKey } from './catalog/catalog.helpers';
import type {
  ApiStorefrontCategory,
  ApiStorefrontProductDetail,
  LandingCatalogProduct,
  LandingCatalogProductDetail,
  LandingCatalogView
} from './catalog/catalog.types';
export type {
  LandingCatalogCategory,
  LandingCatalogProduct,
  LandingCatalogProductDetail,
  LandingCatalogSource,
  LandingCatalogView
} from './catalog/catalog.types';

const catalogPromiseByLocale = new Map<LandingLocale, Promise<LandingCatalogView>>();
const detailCache = new Map<string, Promise<LandingCatalogProductDetail | null>>();

/**
 * Loads the catalog once per locale while the API is healthy.
 *
 * Important architecture note for Astro dev mode:
 * modules stay alive between requests, so if we cached a fallback forever after one
 * failed request, the landing would keep showing "Estado de vitrina" even after the
 * backend comes back. For that reason we evict the cache entry on API failure and let
 * the next request retry against the backend.
 */
async function loadCatalog(locale: LandingLocale): Promise<LandingCatalogView> {
  if (!catalogPromiseByLocale.has(locale)) {
    catalogPromiseByLocale.set(
      locale,
      (async () => {
        const [categories, products] = await Promise.all([
          fetchEnvelope<ApiStorefrontCategory[]>('/storefront/categories'),
          fetchAllApiProducts()
        ]);

        return buildCatalogFromApiData(categories, products, locale);
      })().catch((error) => {
        catalogPromiseByLocale.delete(locale);

        return buildCatalogFromFallback(
          locale,
          error instanceof Error ? error.message : 'No se pudo leer el API del storefront.'
        );
      })
    );
  }

  return catalogPromiseByLocale.get(locale) as Promise<LandingCatalogView>;
}
/**
 * Fetches the richer product detail only when the summary was loaded from the API.
 * The landing uses this to keep list pages light and detail pages informative.
 */
async function buildProductDetailFromApi(
  id: string,
  summary: LandingCatalogProduct,
  sourceMessage: string | null,
  locale: LandingLocale
): Promise<LandingCatalogProductDetail> {
  const detail = await fetchEnvelope<ApiStorefrontProductDetail>(`/storefront/products/${id}`);
  return mapApiProductDetail(detail, summary, sourceMessage, locale);
}

export async function getLandingCatalogView(options?: {
  featuredLimit?: number;
  productLimit?: number;
  locale?: LandingLocale;
}): Promise<LandingCatalogView> {
  const locale = options?.locale ?? 'es';
  const catalog = await loadCatalog(locale);
  const featuredLimit = options?.featuredLimit ?? catalog.featuredProducts.length;
  const productLimit = options?.productLimit ?? catalog.products.length;

  return {
    ...catalog,
    featuredProducts: catalog.featuredProducts.slice(0, featuredLimit),
    products: catalog.products.slice(0, productLimit)
  };
}

/**
 * Astro uses this function during static path generation for product detail pages.
 * We read the Spanish catalog as the canonical source because ids are locale-agnostic.
 */
export async function getLandingProductPaths(): Promise<Array<{ id: string }>> {
  const catalog = await loadCatalog('es');
  return catalog.products.map((product) => ({ id: String(product.id) }));
}

export async function getLandingProductDetail(
  id: string,
  locale: LandingLocale = 'es'
): Promise<LandingCatalogProductDetail | null> {
  const normalizedId = String(id).trim();

  if (!normalizedId) {
    return null;
  }

  const cacheKey = `${locale}:${normalizedId}`;

  if (!detailCache.has(cacheKey)) {
    detailCache.set(
      cacheKey,
      (async () => {
        const catalog = await loadCatalog(locale);
        const summary = catalog.products.find((product) => String(product.id) === normalizedId);

        if (!summary) {
          detailCache.delete(cacheKey);
          return null;
        }

        if (catalog.source === 'api' && /^\d+$/.test(normalizedId)) {
          try {
            return await buildProductDetailFromApi(normalizedId, summary, catalog.sourceMessage, locale);
          } catch (error) {
            detailCache.delete(cacheKey);

            return buildFallbackDetail(
              summary,
              fallbackSourceMessage(
                error instanceof Error ? error.message : 'No se pudo ampliar el detalle del producto.',
                locale
              ),
              locale
            );
          }
        }

        detailCache.delete(cacheKey);
        return buildFallbackDetail(summary, catalog.sourceMessage, locale);
      })()
    );
  }

  return detailCache.get(cacheKey) ?? null;
}

/**
 * Keeps related products consistent with the same data source currently visible in the
 * page so the landing never mixes API and fallback records in a single view.
 */
export async function getLandingRelatedProducts(
  product: LandingCatalogProduct,
  limit = 3,
  locale: LandingLocale = 'es'
): Promise<LandingCatalogProduct[]> {
  const catalog = await loadCatalog(locale);

  return catalog.products
    .filter(
      (candidate) =>
        candidate.id !== product.id &&
        normalizeKey(candidate.category) === normalizeKey(product.category)
    )
    .slice(0, limit);
}
