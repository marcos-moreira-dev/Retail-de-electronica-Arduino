/*
 * Pure helper utilities for catalog transformation. These functions have no UI dependency, which makes them easier to test and reuse.
 */

import type { LandingLocale } from '../../i18n/site';
import { formatLandingCurrency } from '../landing-locale';
import type { ApiAvailabilityStatus, LandingCatalogProduct } from './catalog.types';

/*
 * Produces URL-safe slugs from labels that may contain spaces or accents.
 * The `normalize('NFD')` + accent-regex pattern is a common Unicode strategy to remove
 * diacritics without manually listing every accented character.
 */
export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* Semantic alias used when we compare catalog values and want to express intent. */
export function normalizeKey(value: string): string {
  return slugify(value);
}

/* Backend prices arrive as strings; this narrows them into safe numbers or nulls. */
export function parseMoney(value: string | null): number | null {
  if (value === null || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/* Tiny i18n helper for modules that are intentionally lighter than a full translation system. */
export function localizedText(locale: LandingLocale, values: { es: string; en: string }): string {
  return locale === 'en' ? values.en : values.es;
}

/* Builds the compact price label used by cards and detail pages. */
export function buildPriceLabel(min: string | null, max: string | null, locale: LandingLocale): string {
  const minValue = parseMoney(min);
  const maxValue = parseMoney(max);

  if (minValue === null && maxValue === null) {
    return localizedText(locale, {
      es: 'Consultar',
      en: 'Contact us'
    });
  }

  if (minValue !== null && maxValue !== null && minValue !== maxValue) {
    return `${formatLandingCurrency(minValue, locale)} - ${formatLandingCurrency(maxValue, locale)}`;
  }

  return formatLandingCurrency(minValue ?? maxValue ?? 0, locale);
}

/* Badge = short commercial status for cards. */
export function availabilityBadge(
  status: ApiAvailabilityStatus,
  hasStock: boolean,
  locale: LandingLocale
): string {
  if (!hasStock || status === 'OUT_OF_STOCK') {
    return localizedText(locale, { es: 'Sin stock', en: 'Out of stock' });
  }

  if (status === 'LOW_STOCK') {
    return localizedText(locale, { es: 'Alta rotación', en: 'High demand' });
  }

  return localizedText(locale, { es: 'Disponible', en: 'Available' });
}

/* Label = longer accessibility-friendly explanation for assistive text and details. */
export function availabilityLabel(
  status: ApiAvailabilityStatus,
  hasStock: boolean,
  locale: LandingLocale
): string {
  if (!hasStock || status === 'OUT_OF_STOCK') {
    return localizedText(locale, {
      es: 'No disponible hoy',
      en: 'Not available today'
    });
  }

  if (status === 'LOW_STOCK') {
    return localizedText(locale, {
      es: 'Disponible con stock corto',
      en: 'Available with limited stock'
    });
  }

  return localizedText(locale, {
    es: 'Disponible para compra',
    en: 'Available for purchase'
  });
}

/* Copy used when the landing had to fall back to local showcase data. */
export function fallbackSourceMessage(reason: string | undefined, locale: LandingLocale): string {
  return localizedText(locale, {
    es: reason
      ? 'Mostramos una selección local mientras actualizamos la vitrina comercial.'
      : 'Mostramos una selección local temporal para mantener la vitrina activa.',
    en: reason
      ? 'Showing a local selection while the commercial showcase is updated.'
      : 'Showing a temporary local selection to keep this showcase available.'
  });
}

/* Anchor ids let category pills scroll to sections without client-side routing. */
export function buildCategoryAnchor(name: string): string {
  return `categoria-${slugify(name)}`;
}

/*
 * Keeps featured products useful by preferring available items first.
 * We clone before sorting because `sort()` mutates arrays in place and we do not want to alter
 * the original collection that may still be used elsewhere.
 */
export function rankFeaturedProducts(
  products: LandingCatalogProduct[],
  limit: number
): LandingCatalogProduct[] {
  return [...products]
    .sort((left, right) => Number(right.hasStock) - Number(left.hasStock) || left.name.localeCompare(right.name))
    .slice(0, limit);
}
