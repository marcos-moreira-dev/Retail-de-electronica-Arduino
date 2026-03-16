import { ShippingType } from '@prisma/client';

export type StorefrontDeliveryEstimate = {
  shippingType: ShippingType;
  label: string;
  minHours: number;
  maxHours: number;
};

export function estimateStorefrontDelivery(
  shippingType: ShippingType,
  address: string | null,
): StorefrontDeliveryEstimate {
  if (shippingType === ShippingType.RETIRO) {
    return {
      shippingType,
      label: 'Retiro estimado en tienda entre 2 y 4 horas laborables.',
      minHours: 2,
      maxHours: 4,
    };
  }

  const normalized = normalizeText(address || '');

  if (normalized.includes('guayaquil')) {
    return {
      shippingType,
      label: 'Entrega hipotetica dentro de 6 a 24 horas en Guayaquil.',
      minHours: 6,
      maxHours: 24,
    };
  }

  if (
    normalized.includes('samborondon') ||
    normalized.includes('daule') ||
    normalized.includes('duran')
  ) {
    return {
      shippingType,
      label: 'Entrega hipotetica entre 24 y 48 horas en area metropolitana.',
      minHours: 24,
      maxHours: 48,
    };
  }

  return {
    shippingType,
    label: 'Entrega hipotetica entre 48 y 96 horas segun la zona indicada.',
    minHours: 48,
    maxHours: 96,
  };
}

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
