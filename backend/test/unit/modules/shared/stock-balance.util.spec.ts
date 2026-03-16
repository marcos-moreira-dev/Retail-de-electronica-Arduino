import { MovementType } from '@prisma/client';

import { buildStockMap } from '../../../../src/modules/shared/application/stock-balance.util';

describe('buildStockMap', () => {
  it('applies movement signs per sku', () => {
    const result = buildStockMap([
      { skuId: 1, type: MovementType.ENTRADA, quantity: 10 },
      { skuId: 1, type: MovementType.SALIDA, quantity: 3 },
      { skuId: 1, type: MovementType.AJUSTE, quantity: -2 },
      { skuId: 2, type: MovementType.DEVOLUCION, quantity: 4 },
    ]);

    expect(result.get(1)).toBe(5);
    expect(result.get(2)).toBe(4);
  });
});
