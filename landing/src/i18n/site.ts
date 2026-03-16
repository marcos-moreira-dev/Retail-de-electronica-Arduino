/*
 * Route and copy registry for the landing. It centralizes locale-aware paths, shared labels and alternate-link generation for SEO/i18n.
 */

export const landingLocales = ['es', 'en'] as const;

export type LandingLocale = (typeof landingLocales)[number];
export type LandingNavKey = 'home' | 'catalog' | 'about' | 'contact' | 'accessibility';
export type LandingPageKey = LandingNavKey | 'product';
export type LandingRouteParams = {
  id?: string | number;
};

type LandingCommonCopy = {
  htmlLang: string;
  skipLink: string;
  languageSwitcherLabel: string;
  languages: Record<LandingLocale, string>;
  brandName: string;
  brandTagline: string;
  nav: Record<Exclude<LandingNavKey, 'accessibility'>, string>;
  storefrontCta: string;
  footer: {
    summaryTitle: string;
    summaryBody: string;
    linksTitle: string;
    homeLabel: string;
    catalogLabel: string;
    aboutLabel: string;
    contactLabel: string;
    accessibilityLabel: string;
    contactTitle: string;
    contactCity: string;
    contactSchedule: string;
    contactResponse: string;
  };
};

const DEFAULT_LANDING_SITE_URL = 'http://localhost:4321';

/*
 * This object is our lightweight i18n store for labels that repeat across routes.
 * It avoids introducing a heavier i18n library for a mostly static marketing site.
 */
const landingCommonCopy: Record<LandingLocale, LandingCommonCopy> = {
  es: {
    htmlLang: 'es-EC',
    skipLink: 'Saltar al contenido principal',
    languageSwitcherLabel: 'Idioma del sitio',
    languages: {
      es: 'Español',
      en: 'English'
    },
    brandName: 'ElectroMakers GYE',
    brandTagline: 'Componentes y kits para proyectos reales',
    nav: {
      home: 'Inicio',
      catalog: 'Catálogo',
      about: 'Nosotros',
      contact: 'Contacto'
    },
    storefrontCta: 'Entrar a la tienda',
    footer: {
      summaryTitle: 'ElectroMakers GYE',
      summaryBody:
        'Kits, sensores y placas con orientación clara para aprender, prototipar y vender sin ruido.',
      linksTitle: 'Explora la tienda',
      homeLabel: 'Inicio',
      catalogLabel: 'Catálogo destacado',
      aboutLabel: 'Sobre nosotros',
      contactLabel: 'Contacto',
      accessibilityLabel: 'Accesibilidad',
      contactTitle: 'Contacto',
      contactCity: 'Guayaquil, Ecuador',
      contactSchedule: 'Lunes a sábado',
      contactResponse: 'Respuesta por WhatsApp y correo comercial'
    }
  },
  en: {
    htmlLang: 'en',
    skipLink: 'Skip to main content',
    languageSwitcherLabel: 'Site language',
    languages: {
      es: 'Español',
      en: 'English'
    },
    brandName: 'ElectroMakers GYE',
    brandTagline: 'Components and kits for real projects',
    nav: {
      home: 'Home',
      catalog: 'Catalog',
      about: 'About',
      contact: 'Contact'
    },
    storefrontCta: 'Open store',
    footer: {
      summaryTitle: 'ElectroMakers GYE',
      summaryBody:
        'Kits, sensors and boards with practical guidance for learning, prototyping and small business builds.',
      linksTitle: 'Explore the store',
      homeLabel: 'Home',
      catalogLabel: 'Featured catalog',
      aboutLabel: 'About',
      contactLabel: 'Contact',
      accessibilityLabel: 'Accessibility',
      contactTitle: 'Contact',
      contactCity: 'Guayaquil, Ecuador',
      contactSchedule: 'Monday to Saturday',
      contactResponse: 'Replies by WhatsApp and sales email'
    }
  }
};

/* Read shared copy for the active locale. */
export function getLandingCommonCopy(locale: LandingLocale): LandingCommonCopy {
  return landingCommonCopy[locale];
}

/* Ensures canonical/alternate URLs are always built from a consistent site origin. */
function normalizeSiteUrl(value: string | undefined): string {
  const normalized = (value || DEFAULT_LANDING_SITE_URL).trim() || DEFAULT_LANDING_SITE_URL;
  return normalized.endsWith('/') ? normalized : `${normalized}/`;
}

/* Returns the public site URL used by canonical tags and OG metadata. */
export function getLandingSiteUrl(): string {
  return normalizeSiteUrl(import.meta.env.PUBLIC_SITE_URL ?? import.meta.env.SITE ?? DEFAULT_LANDING_SITE_URL);
}

/*
 * Central route builder for every landing page.
 * Using a typed function instead of string literals reduces broken links during refactors.
 */
export function getLandingPath(
  locale: LandingLocale,
  page: LandingPageKey,
  params: LandingRouteParams = {}
): string {
  const productId = params.id ? String(params.id) : '';

  if (locale === 'en') {
    switch (page) {
      case 'home':
        return '/en';
      case 'catalog':
        return '/en/catalog';
      case 'about':
        return '/en/about';
      case 'contact':
        return '/en/contact';
      case 'accessibility':
        return '/en/accessibility';
      case 'product':
        return `/en/product/${productId}`;
    }
  }

  switch (page) {
    case 'home':
      return '/';
    case 'catalog':
      return '/catalogo';
    case 'about':
      return '/sobre-nosotros';
    case 'contact':
      return '/contacto';
    case 'accessibility':
      return '/accesibilidad';
    case 'product':
      return `/producto/${productId}`;
  }
}

/* Builds absolute URLs for SEO metadata and alternate language tags. */
export function getLandingAbsoluteUrl(
  locale: LandingLocale,
  page: LandingPageKey,
  params: LandingRouteParams = {}
): string {
  return new URL(getLandingPath(locale, page, params), getLandingSiteUrl()).toString();
}

/*
 * Astro image imports and public-folder assets do not share the same path shape.
 * This helper normalizes both forms so metadata and fallbacks can point to a public URL.
 */
export function toLandingPublicAssetPath(path: string): string {
  const normalized = path.replace(/\\/g, '/');

  if (normalized.startsWith('/')) {
    return normalized;
  }

  const publicMarker = '/public/';
  const publicIndex = normalized.indexOf(publicMarker);
  if (publicIndex >= 0) {
    return normalized.slice(publicIndex + publicMarker.length - 1);
  }

  if (normalized.startsWith('public/')) {
    return `/${normalized.slice('public'.length)}`;
  }

  return `/${normalized.replace(/^\.?\//, '')}`;
}

/* Converts any landing asset path into an absolute URL for social/meta tags. */
export function getLandingAbsoluteAssetUrl(path: string): string {
  return new URL(toLandingPublicAssetPath(path), getLandingSiteUrl()).toString();
}

/* Produces alternate-language link descriptors for SEO. */
export function getLandingAlternateLinks(
  page: LandingPageKey,
  params: LandingRouteParams = {}
): Array<{ locale: LandingLocale; href: string; hrefLang: string }> {
  return landingLocales.map((locale) => ({
    locale,
    href: getLandingAbsoluteUrl(locale, page, params),
    hrefLang: landingCommonCopy[locale].htmlLang
  }));
}

/* Produces the language-switch UI model for the current route. */
export function getLandingLanguageSwitch(
  currentLocale: LandingLocale,
  page: LandingPageKey,
  params: LandingRouteParams = {}
): Array<{ locale: LandingLocale; label: string; href: string; current: boolean }> {
  return landingLocales.map((locale) => ({
    locale,
    label: landingCommonCopy[currentLocale].languages[locale],
    href: getLandingPath(locale, page, params),
    current: locale === currentLocale
  }));
}
