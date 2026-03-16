/*
 * Locale formatting helpers shared by the landing. This module keeps currency/text formatting out of page components.
 */

import type { LandingLocale } from '../i18n/site';

/*
 * The landing only displays reference prices in USD, but it still adapts separators,
 * symbol placement and grouping to the active locale so Spanish and English pages feel native.
 */
export function formatLandingCurrency(value: number, locale: LandingLocale): string {
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'es-EC', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}
