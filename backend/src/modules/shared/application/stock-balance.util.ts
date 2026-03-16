import { MovementType } from '@prisma/client';

type MovementAggregate = {
  skuId: number;
  type: MovementType;
  quantity: number;
};

export function signedQuantity(type: MovementType, quantity: number) {
  switch (type) {
    case MovementType.ENTRADA:
      return +quantity;
    case MovementType.SALIDA:
      return -quantity;
    case MovementType.DEVOLUCION:
      return +quantity;
    case MovementType.AJUSTE:
      return quantity;
    default:
      return quantity;
  }
}

export function buildStockMap(groups: MovementAggregate[]) {
  const stockMap = new Map<number, number>();

  for (const group of groups) {
    const signed = signedQuantity(group.type, group.quantity);
    stockMap.set(group.skuId, (stockMap.get(group.skuId) ?? 0) + signed);
  }

  return stockMap;
}
