import { InventoryReasonCode, MovementType } from '@prisma/client';

import { InventoryService } from '../../../../src/modules/inventory/application/inventory.service';

describe('InventoryService', () => {
  const repository = {
    findActiveUserById: jest.fn(),
    countActiveSkus: jest.fn(),
    findActiveSkus: jest.fn(),
    groupStockBySkuIds: jest.fn(),
    countMovements: jest.fn(),
    findMovements: jest.fn(),
    findActiveSkuById: jest.fn(),
    createAdjustment: jest.fn(),
    findAdjustmentByRequestKey: jest.fn(),
  };

  let service: InventoryService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    repository.findAdjustmentByRequestKey.mockResolvedValue(null);
    service = new InventoryService(repository as any);
  });

  it('marks stock below minStock in stock projection', async () => {
    repository.countActiveSkus.mockResolvedValue(1);
    repository.findActiveSkus.mockResolvedValue([
      {
        id: 5,
        skuCode: 'UNO-R3',
        brand: 'Arduino',
        version: 'R3',
        isOriginal: true,
        referencePrice: 18,
        minStock: 4,
        product: {
          id: 2,
          name: 'Arduino Uno',
          category: { id: 1, name: 'Placas' },
        },
      },
    ]);
    repository.groupStockBySkuIds.mockResolvedValue([
      { skuId: 5, type: MovementType.ENTRADA, _sum: { quantity: 3 } },
    ]);

    const result = await service.getStock({});

    expect(result.items[0]).toEqual(
      expect.objectContaining({
        skuId: 5,
        minStock: 4,
        stock: 3,
        belowMinStock: true,
      }),
    );
  });

  it('defaults adjustments to AJUSTE_MANUAL', async () => {
    repository.findActiveUserById.mockResolvedValue({
      id: 1,
      name: 'Bodega',
      username: 'bodega',
    });
    repository.findActiveSkuById.mockResolvedValue({
      id: 5,
      skuCode: 'UNO-R3',
      product: {
        id: 2,
        name: 'Arduino Uno',
        category: { id: 1, name: 'Placas' },
      },
    });
    repository.createAdjustment.mockResolvedValue({
      id: 10,
      skuId: 5,
      type: MovementType.AJUSTE,
      quantity: -1,
      reason: 'conteo',
      reasonCode: InventoryReasonCode.AJUSTE_MANUAL,
      purchaseId: null,
      saleId: null,
      returnId: null,
      createdAt: new Date(),
      createdBy: {
        id: 1,
        name: 'Bodega',
        username: 'bodega',
      },
      sku: {
        id: 5,
        skuCode: 'UNO-R3',
        product: {
          id: 2,
          name: 'Arduino Uno',
          category: { id: 1, name: 'Placas' },
        },
      },
    });

    await service.createAdjustment({
      skuId: 5,
      quantity: -1,
      reason: 'conteo',
      createdById: 1,
    });

    expect(repository.createAdjustment).toHaveBeenCalledWith(
      expect.objectContaining({
        requestKey: null,
        reasonCode: InventoryReasonCode.AJUSTE_MANUAL,
      }),
    );
  });

  it('returns the existing adjustment when the same idempotency key is retried', async () => {
    repository.findActiveUserById.mockResolvedValue({
      id: 1,
      name: 'Bodega',
      username: 'bodega',
    });
    repository.findActiveSkuById.mockResolvedValue({
      id: 5,
      skuCode: 'UNO-R3',
      product: {
        id: 2,
        name: 'Arduino Uno',
        category: { id: 1, name: 'Placas' },
      },
    });
    repository.findAdjustmentByRequestKey.mockResolvedValue({
      id: 10,
      skuId: 5,
      type: MovementType.AJUSTE,
      quantity: -1,
      reason: 'conteo',
      reasonCode: InventoryReasonCode.AJUSTE_MANUAL,
      purchaseId: null,
      saleId: null,
      returnId: null,
      createdAt: new Date(),
      createdBy: {
        id: 1,
        name: 'Bodega',
        username: 'bodega',
      },
      sku: {
        id: 5,
        skuCode: 'UNO-R3',
        product: {
          id: 2,
          name: 'Arduino Uno',
          category: { id: 1, name: 'Placas' },
        },
      },
    });

    const result = await service.createAdjustment(
      {
        skuId: 5,
        quantity: -1,
        reason: 'conteo',
        createdById: 1,
      } as any,
      { idempotencyKey: 'adjustment-key-001' },
    );

    expect(repository.createAdjustment).not.toHaveBeenCalled();
    expect(result.id).toBe(10);
  });
});
