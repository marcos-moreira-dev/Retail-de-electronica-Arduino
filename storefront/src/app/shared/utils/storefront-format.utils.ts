import {
  AvailabilityStatus,
  OrderStatus,
  ShippingStatus,
  ShippingType,
  StorefrontProductListItem
} from '../../core/api/storefront-api.models';

export function parseMoney(value: string | null | undefined): number {
  return value ? Number(value) : 0;
}

export function formatAvailabilityStatus(status: AvailabilityStatus): string {
  switch (status) {
    case 'IN_STOCK':
      return 'Disponible';
    case 'LOW_STOCK':
      return 'Stock limitado';
    default:
      return 'Agotado';
  }
}

export function formatShippingType(type: ShippingType): string {
  return type === 'RETIRO' ? 'Retiro en tienda' : 'Envio';
}

export function formatShippingStatus(status: ShippingStatus): string {
  switch (status) {
    case 'EN_RUTA':
      return 'En ruta';
    case 'ENTREGADO':
      return 'Entregado';
    default:
      return 'Pendiente';
  }
}

export function formatOrderStatus(status: OrderStatus): string {
  return status
    .toLowerCase()
    .split('_')
    .map((fragment) => fragment.charAt(0).toUpperCase() + fragment.slice(1))
    .join(' ');
}

export function formatProductPriceRange(
  product: Pick<StorefrontProductListItem, 'minReferencePrice' | 'maxReferencePrice'>
): string {
  if (!product.minReferencePrice && !product.maxReferencePrice) {
    return 'Precio por confirmar';
  }

  if (product.minReferencePrice && product.maxReferencePrice) {
    if (product.minReferencePrice === product.maxReferencePrice) {
      return product.minReferencePrice;
    }

    return `${product.minReferencePrice} - ${product.maxReferencePrice}`;
  }

  return product.minReferencePrice ?? product.maxReferencePrice ?? 'Precio por confirmar';
}

export function statusTone(
  status: AvailabilityStatus | ShippingStatus | OrderStatus
): 'ok' | 'warn' | 'muted' {
  if (
    status === 'IN_STOCK' ||
    status === 'ENTREGADO' ||
    status === 'CONFIRMADO' ||
    status === 'EMPACADO' ||
    status === 'ENVIADO'
  ) {
    return 'ok';
  }

  if (status === 'LOW_STOCK' || status === 'PENDIENTE') {
    return 'warn';
  }

  return 'muted';
}

export function statusToneClass(
  status: AvailabilityStatus | ShippingStatus | OrderStatus
): string {
  return `sf-status-pill--${statusTone(status)}`;
}

export function toAssetSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function storefrontProductCoverPath(productName: string): string {
  return `storefront/public/images/products/${toAssetSlug(productName)}/cover.webp`;
}

export function storefrontCategoryCoverPath(categoryName: string): string {
  const normalized = categoryName.toLowerCase();

  if (normalized.includes('kit')) {
    return 'storefront/public/images/categories/categoria-kits-cover.webp';
  }

  if (normalized.includes('sensor')) {
    return 'storefront/public/images/categories/categoria-sensores-cover.webp';
  }

  if (
    normalized.includes('placa') ||
    normalized.includes('controlador') ||
    normalized.includes('board') ||
    normalized.includes('arduino') ||
    normalized.includes('esp')
  ) {
    return 'storefront/public/images/categories/categoria-placas-cover.webp';
  }

  return `storefront/public/images/categories/categoria-${toAssetSlug(categoryName)}-cover.webp`;
}
