/*
 * Shared TypeScript contracts for the landing catalog flow. These types document the boundary between API data, fallback data and rendered view models.
 */

import type { ImageMetadata } from 'astro';

/*
 * Backend responses are wrapped in a project-wide envelope (`ok`, `data`, `meta`).
 * Modelling the success and failure variants explicitly makes TypeScript force us to handle both.
 */
export type ApiEnvelope<T> =
  | {
      ok: true;
      data: T;
      meta: {
        path: string;
        requestId: string;
        timestamp: string;
      };
    }
  | {
      ok: false;
      message?: string;
    };

/* Mirrors the paginated shape returned by list endpoints. */
export type ApiPaginatedResponse<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/* Small shared union that keeps UI/status mapping exhaustive. */
export type ApiAvailabilityStatus = 'OUT_OF_STOCK' | 'LOW_STOCK' | 'IN_STOCK';

/* Raw category DTO returned by the storefront API. */
export type ApiStorefrontCategory = {
  id: number;
  name: string;
  description: string | null;
  productCount: number;
};

/* Raw list-item DTO returned by the storefront products endpoint. */
export type ApiStorefrontProductListItem = {
  id: number;
  name: string;
  description: string | null;
  category: {
    id: number;
    name: string;
  };
  skuCount: number;
  minReferencePrice: string | null;
  maxReferencePrice: string | null;
  hasStock: boolean;
  availabilityStatus: ApiAvailabilityStatus;
};

/* Richer DTO returned by the single-product endpoint. */
export type ApiStorefrontProductDetail = ApiStorefrontProductListItem & {
  category: {
    id: number;
    name: string;
    description: string | null;
  };
  skus: Array<{
    id: number;
    skuCode: string;
    brand: string | null;
    version: string | null;
    isOriginal: boolean;
    voltage: string | null;
    referencePrice: string | null;
    availabilityStatus: ApiAvailabilityStatus;
    canPurchase: boolean;
  }>;
};

/* Distinguishes real API data from local showcase fallback data in the UI. */
export type LandingCatalogSource = 'api' | 'fallback';

/* UI-friendly category model consumed by Astro components. */
export type LandingCatalogCategory = {
  id: string;
  name: string;
  description: string;
  href: string;
  imagePath: string;
  imageAsset?: ImageMetadata;
  productCount: number;
  anchorId: string;
};

/* UI-friendly product card model consumed by Astro components. */
export type LandingCatalogProduct = {
  id: string;
  name: string;
  description: string;
  price: string;
  category: string;
  categoryId: string;
  badge: string;
  imagePath: string;
  imageAsset?: ImageMetadata;
  availabilityLabel: string;
  hasStock: boolean;
};

/* UI-friendly product detail model consumed by the product detail page. */
export type LandingCatalogProductDetail = LandingCatalogProduct & {
  source: LandingCatalogSource;
  sourceMessage: string | null;
  skuCount: number;
  categoryDescription: string;
  skus: Array<{
    id: string;
    skuCode: string;
    brand: string | null;
    version: string | null;
    isOriginal: boolean;
    voltage: string | null;
    referencePriceLabel: string;
    availabilityLabel: string;
    canPurchase: boolean;
  }>;
};

/* Whole catalog payload shape used by landing pages. */
export type LandingCatalogView = {
  source: LandingCatalogSource;
  sourceMessage: string | null;
  categories: LandingCatalogCategory[];
  featuredProducts: LandingCatalogProduct[];
  products: LandingCatalogProduct[];
};

/* Large page size keeps pagination logic out of the landing because the dataset is intentionally small. */
export const PRODUCT_PAGE_SIZE = 100;
