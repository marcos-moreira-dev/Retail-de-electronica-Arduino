import { BadRequestException, NotFoundException } from '@nestjs/common';
import { MovementType, Prisma } from '@prisma/client';

import { StorefrontCartService } from '../../../../src/modules/storefront/application/storefront-cart.service';

describe('StorefrontCartService', () => {
  const repository = {
    ensureCartByCustomerAccountId: jest.fn(),
    findPublishedSkuById: jest.fn(),
    groupStockBySkuIds: jest.fn(),
    groupReservedQuantitiesBySkuIds: jest.fn(),
    upsertItem: jest.fn(),
    deleteItem: jest.fn(),
    clearCart: jest.fn(),
  };

  let service: StorefrontCartService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new StorefrontCartService(repository as any);
  });

  it('adds a published storefront sku to cart when stock is sufficient', async () => {
    repository.ensureCartByCustomerAccountId.mockResolvedValue({
      id: 1,
      items: [],
    });
    repository.findPublishedSkuById.mockResolvedValue({
      id: 100,
      skuCode: 'HC-SR04-ORIG',
      referencePrice: new Prisma.Decimal(3.5),
      product: { id: 50, name: 'Sensor HC-SR04' },
    });
    repository.groupStockBySkuIds.mockResolvedValue([
      { skuId: 100, type: MovementType.ENTRADA, _sum: { quantity: 5 } },
    ]);
    repository.groupReservedQuantitiesBySkuIds.mockResolvedValue([
      { skuId: 100, _sum: { quantity: 1 } },
    ]);
    repository.upsertItem.mockResolvedValue(undefined);
    repository.ensureCartByCustomerAccountId
      .mockResolvedValueOnce({ id: 1, items: [] })
      .mockResolvedValueOnce({
        id: 1,
        items: [
          {
            skuId: 100,
            quantity: 2,
            unitPriceSnapshot: new Prisma.Decimal(3.5),
            sku: {
              id: 100,
              skuCode: 'HC-SR04-ORIG',
              brand: 'ElectroMakers',
              version: 'v2',
              minStock: 2,
              referencePrice: new Prisma.Decimal(3.5),
              product: {
                id: 50,
                name: 'Sensor HC-SR04',
              },
            },
          },
        ],
      });

    const result = await service.setItem(4, {
      skuId: 100,
      quantity: 2,
    });

    expect(repository.upsertItem).toHaveBeenCalledWith({
      cartId: 1,
      skuId: 100,
      quantity: 2,
      unitPriceSnapshot: 3.5,
    });
    expect(result.items[0]).toMatchObject({
      skuId: 100,
      quantity: 2,
      canCheckout: true,
    });
  });

  it('rejects cart item when storefront sku does not exist', async () => {
    repository.ensureCartByCustomerAccountId.mockResolvedValue({
      id: 1,
      items: [],
    });
    repository.findPublishedSkuById.mockResolvedValue(null);

    await expect(
      service.setItem(4, {
        skuId: 999,
        quantity: 1,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects cart item when effective stock is insufficient', async () => {
    repository.ensureCartByCustomerAccountId.mockResolvedValue({
      id: 1,
      items: [],
    });
    repository.findPublishedSkuById.mockResolvedValue({
      id: 100,
      skuCode: 'HC-SR04-ORIG',
      referencePrice: new Prisma.Decimal(3.5),
      product: { id: 50, name: 'Sensor HC-SR04' },
    });
    repository.groupStockBySkuIds.mockResolvedValue([
      { skuId: 100, type: MovementType.ENTRADA, _sum: { quantity: 3 } },
    ]);
    repository.groupReservedQuantitiesBySkuIds.mockResolvedValue([
      { skuId: 100, _sum: { quantity: 2 } },
    ]);

    await expect(
      service.setItem(4, {
        skuId: 100,
        quantity: 2,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
