import { MovementType, PrismaClient } from '@prisma/client';

export const BASE_DATE = new Date('2026-03-08T15:00:00.000Z');
export const DEV_PASSWORD = 'admin123';

export function atOffset(daysBack: number, hour = 10, minute = 0) {
  const date = new Date(BASE_DATE);
  date.setUTCDate(date.getUTCDate() - daysBack);
  date.setUTCHours(hour, minute, 0, 0);
  return date;
}

export function decimal(value: number) {
  return value.toFixed(2);
}

export function roundMoney(value: number) {
  return Number(value.toFixed(2));
}

export function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
}

export function usernameFromName(value: string, suffix?: number) {
  const base = slugify(value);
  return suffix === undefined ? base : `${base}.${suffix}`;
}

export function uniquePhone(index: number) {
  return `09${String(80_000_000 + index).padStart(8, '0').slice(-8)}`;
}

export function uniqueCedulaRuc(index: number) {
  return `179${String(1_000_000_000 + index).padStart(10, '0').slice(-10)}`;
}

export function publicCode(index: number) {
  return `WEB-2026-${String(index + 1).padStart(4, '0')}`;
}

export function signedQuantity(type: MovementType, quantity: number) {
  switch (type) {
    case MovementType.ENTRADA:
    case MovementType.DEVOLUCION:
      return quantity;
    case MovementType.SALIDA:
      return -quantity;
    case MovementType.AJUSTE:
      return quantity;
    default:
      return quantity;
  }
}

export function applyStock(
  stockBySkuId: Map<number, number>,
  skuId: number,
  type: MovementType,
  quantity: number,
) {
  const current = stockBySkuId.get(skuId) ?? 0;
  stockBySkuId.set(skuId, current + signedQuantity(type, quantity));
}

export function priceFromReference(reference: unknown, fallback: number) {
  const parsed = Number(reference ?? fallback);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function pickRing<T>(items: readonly T[], index: number) {
  return items[index % items.length];
}

export async function resetDatabase(prisma: PrismaClient) {
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      "audit_logs",
      "inventory_movements",
      "return_items",
      "returns",
      "payments",
      "sale_items",
      "sales",
      "shipping",
      "order_items",
      "orders",
      "shopping_cart_items",
      "shopping_carts",
      "customer_accounts",
      "customer_addresses",
      "purchase_items",
      "purchases",
      "skus",
      "products",
      "categories",
      "customers",
      "suppliers",
      "users",
      "roles"
    RESTART IDENTITY CASCADE;
  `);
}
