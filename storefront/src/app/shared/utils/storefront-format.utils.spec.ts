import {
  formatProductPriceRange,
  statusToneClass,
  storefrontCategoryCoverPath,
  storefrontProductCoverPath,
  toAssetSlug
} from './storefront-format.utils';

describe('storefront-format.utils', () => {
  it('normaliza slugs para nombres de producto', () => {
    expect(toAssetSlug('Arduino Úno R3 / Starter')).toBe('arduino-uno-r3-starter');
  });

  it('genera una sola ruta cover por producto', () => {
    expect(storefrontProductCoverPath('Starter UNO Lab')).toBe(
      'storefront/public/images/products/starter-uno-lab/cover.webp'
    );
  });

  it('mapea categorias conocidas a covers existentes', () => {
    expect(storefrontCategoryCoverPath('Kits de inicio')).toBe(
      'storefront/public/images/categories/categoria-kits-cover.webp'
    );
    expect(storefrontCategoryCoverPath('Sensores y actuadores')).toBe(
      'storefront/public/images/categories/categoria-sensores-cover.webp'
    );
    expect(storefrontCategoryCoverPath('Placas Arduino y ESP')).toBe(
      'storefront/public/images/categories/categoria-placas-cover.webp'
    );
  });

  it('calcula rangos de precio legibles', () => {
    expect(
      formatProductPriceRange({
        minReferencePrice: '12.00',
        maxReferencePrice: '12.00'
      })
    ).toBe('12.00');

    expect(
      formatProductPriceRange({
        minReferencePrice: '12.00',
        maxReferencePrice: '18.50'
      })
    ).toBe('12.00 - 18.50');
  });

  it('mapea disponibilidad a clases visuales consistentes', () => {
    expect(statusToneClass('IN_STOCK')).toBe('sf-status-pill--ok');
    expect(statusToneClass('LOW_STOCK')).toBe('sf-status-pill--warn');
    expect(statusToneClass('OUT_OF_STOCK')).toBe('sf-status-pill--muted');
  });
});
