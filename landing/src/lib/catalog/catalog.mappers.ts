/*
 * Mapping layer between backend DTOs and the simplified view models used by the landing UI. This protects components from backend shape changes.
 */

import { categories as fallbackCategories, featuredProducts as fallbackProducts } from '../../data/catalog';
import { getLandingCategoryAsset, getLandingProductAsset } from '../../assets/landing-assets';
import { getLandingPath, type LandingLocale } from '../../i18n/site';
import {
  availabilityBadge,
  availabilityLabel,
  buildCategoryAnchor,
  buildPriceLabel,
  fallbackSourceMessage,
  localizedText,
  normalizeKey,
  rankFeaturedProducts,
  slugify
} from './catalog.helpers';
import type {
  ApiStorefrontCategory,
  ApiStorefrontProductDetail,
  ApiStorefrontProductListItem,
  LandingCatalogCategory,
  LandingCatalogProduct,
  LandingCatalogProductDetail,
  LandingCatalogView
} from './catalog.types';
import { formatLandingCurrency } from '../landing-locale';

/*
 * When the API payload does not provide a matching image, we try to keep visual continuity by
 * resolving a curated local image from the fallback dataset before falling back to a predictable path.
 */
export function resolveFallbackCategoryImage(name: string): string {
  const fallback = fallbackCategories.find((category) => normalizeKey(category.name) === normalizeKey(name));
  return fallback?.imagePath ?? `landing/public/images/categories/${slugify(name)}.webp`;
}

/* Same image resolution strategy as categories, but matching first by id and then by normalized name. */
export function resolveFallbackProductImage(id: string, name: string): string {
  const fallback = fallbackProducts.find(
    (product) => product.id === id || normalizeKey(product.name) === normalizeKey(name)
  );
  return fallback?.imagePath ?? `landing/public/images/products/${slugify(name)}.webp`;
}

/* Maps the backend category DTO into the view model expected by landing components. */
export function mapApiCategory(
  category: ApiStorefrontCategory,
  locale: LandingLocale
): LandingCatalogCategory {
  return {
    id: String(category.id),
    name: category.name,
    description:
      category.description ??
      localizedText(locale, {
        es: 'Categoría publicada lista para exploración comercial.',
        en: 'Published category ready for commercial exploration.'
      }),
    href: `${getLandingPath(locale, 'catalog')}#${buildCategoryAnchor(category.name)}`,
    imagePath: resolveFallbackCategoryImage(category.name),
    imageAsset: getLandingCategoryAsset(category.name),
    productCount: category.productCount,
    anchorId: buildCategoryAnchor(category.name)
  };
}

/* Maps lightweight product list data into the card model consumed by the landing. */
export function mapApiProduct(
  product: ApiStorefrontProductListItem,
  locale: LandingLocale
): LandingCatalogProduct {
  return {
    id: String(product.id),
    name: product.name,
    description:
      product.description ??
      localizedText(locale, {
        es: 'Producto publicado sin descripción ampliada.',
        en: 'Published product without extended description.'
      }),
    price: buildPriceLabel(product.minReferencePrice, product.maxReferencePrice, locale),
    category: product.category.name,
    categoryId: String(product.category.id),
    badge: availabilityBadge(product.availabilityStatus, product.hasStock, locale),
    imagePath: resolveFallbackProductImage(String(product.id), product.name),
    imageAsset: getLandingProductAsset(String(product.id)) ?? getLandingProductAsset(product.name),
    availabilityLabel: availabilityLabel(product.availabilityStatus, product.hasStock, locale),
    hasStock: product.hasStock
  };
}

/* Builds category data entirely from curated local fallback content. */
export function buildFallbackCategories(locale: LandingLocale): LandingCatalogCategory[] {
  return fallbackCategories.map((category) => ({
    id: slugify(category.name),
    name: category.name,
    description: category.description,
    href: `${getLandingPath(locale, 'catalog')}#${buildCategoryAnchor(category.name)}`,
    imagePath: category.imagePath,
    imageAsset: getLandingCategoryAsset(category.name),
    productCount: fallbackProducts.filter(
      (product) => normalizeKey(product.category) === normalizeKey(category.name)
    ).length,
    anchorId: buildCategoryAnchor(category.name)
  }));
}

/* Builds product cards entirely from local fallback content. */
export function buildFallbackProducts(locale: LandingLocale): LandingCatalogProduct[] {
  return fallbackProducts.map((product) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    category: product.category,
    categoryId: slugify(product.category),
    badge: product.badge,
    imagePath: product.imagePath,
    imageAsset: getLandingProductAsset(product.id) ?? getLandingProductAsset(product.name),
    availabilityLabel: localizedText(locale, {
      es: 'Disponible para vitrina',
      en: 'Available for display'
    }),
    hasStock: true
  }));
}

/* Creates the full catalog view when the API is unavailable. */
export function buildCatalogFromFallback(
  locale: LandingLocale,
  reason?: string
): LandingCatalogView {
  const products = buildFallbackProducts(locale);

  return {
    source: 'fallback',
    sourceMessage: fallbackSourceMessage(reason, locale),
    categories: buildFallbackCategories(locale),
    featuredProducts: rankFeaturedProducts(products, 6),
    products
  };
}

/* Creates the full catalog view when the backend API responds successfully. */
export function buildCatalogFromApiData(
  categories: ApiStorefrontCategory[],
  products: ApiStorefrontProductListItem[],
  locale: LandingLocale
): LandingCatalogView {
  const mappedCategories = categories.map((category) => mapApiCategory(category, locale));
  const mappedProducts = products.map((product) => mapApiProduct(product, locale));

  return {
    source: 'api',
    sourceMessage: null,
    categories: mappedCategories,
    featuredProducts: rankFeaturedProducts(mappedProducts, 6),
    products: mappedProducts
  };
}

/* Product detail fallback keeps the page functional even if only summary data is available. */
export function buildFallbackDetail(
  product: LandingCatalogProduct,
  sourceMessage: string | null,
  locale: LandingLocale
): LandingCatalogProductDetail {
  const fallbackCategory = fallbackCategories.find(
    (category) => normalizeKey(category.name) === normalizeKey(product.category)
  );

  return {
    ...product,
    source: 'fallback',
    sourceMessage,
    skuCount: 0,
    categoryDescription:
      fallbackCategory?.description ??
      localizedText(locale, {
        es: 'Categoría sin descripción ampliada.',
        en: 'Category without extended description.'
      }),
    skus: []
  };
}

/* Enriches the summary card model with SKU/category detail returned by the backend. */
export function mapApiProductDetail(
  detail: ApiStorefrontProductDetail,
  summary: LandingCatalogProduct,
  sourceMessage: string | null,
  locale: LandingLocale
): LandingCatalogProductDetail {
  return {
    ...summary,
    source: 'api',
    sourceMessage,
    price: buildPriceLabel(detail.minReferencePrice, detail.maxReferencePrice, locale),
    badge: availabilityBadge(detail.availabilityStatus, detail.hasStock, locale),
    availabilityLabel: availabilityLabel(detail.availabilityStatus, detail.hasStock, locale),
    skuCount: detail.skuCount,
    categoryDescription:
      detail.category.description ??
      localizedText(locale, {
        es: 'Categoría publicada sin descripción ampliada.',
        en: 'Published category without extended description.'
      }),
    skus: detail.skus.map((sku) => ({
      id: String(sku.id),
      skuCode: sku.skuCode,
      brand: sku.brand,
      version: sku.version,
      isOriginal: sku.isOriginal,
      voltage: sku.voltage,
      referencePriceLabel: sku.referencePrice
        ? formatLandingCurrency(Number(sku.referencePrice), locale)
        : localizedText(locale, { es: 'Consultar', en: 'Contact us' }),
      availabilityLabel: availabilityLabel(sku.availabilityStatus, sku.canPurchase, locale),
      canPurchase: sku.canPurchase
    }))
  };
}
