import { MovementType, Prisma } from '@prisma/client';

import { StorefrontService } from '../../../../src/modules/storefront/application/storefront.service';

describe('StorefrontService', () => {
  const repository = {
    findPublishedCategories: jest.fn(),
    countPublishedProducts: jest.fn(),
    findPublishedProducts: jest.fn(),
    findPublishedProductById: jest.fn(),
    groupStockBySkuIds: jest.fn(),
    groupReservedQuantitiesBySkuIds: jest.fn(),
  };

  let service: StorefrontService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new StorefrontService(repository as any);
  });

  it('discounts reserved quantities when computing public availability', async () => {
    repository.countPublishedProducts.mockResolvedValue(1);
    repository.findPublishedProducts.mockResolvedValue([
      {
        id: 2,
        name: 'Arduino Uno R3',
        description: 'Placa publicada',
        category: {
          id: 1,
          name: 'Placas',
        },
        skus: [
          {
            id: 10,
            skuCode: 'ARD-UNO-R3',
            brand: 'Arduino',
            version: 'R3',
            isOriginal: true,
            voltage: '5V',
            referencePrice: new Prisma.Decimal(19.9),
            minStock: 1,
          },
        ],
      },
    ]);
    repository.groupStockBySkuIds.mockResolvedValue([
      { skuId: 10, type: MovementType.ENTRADA, _sum: { quantity: 5 } },
    ]);
    repository.groupReservedQuantitiesBySkuIds.mockResolvedValue([
      { skuId: 10, _sum: { quantity: 5 } },
    ]);

    const result = await service.listProducts({});

    expect(result.items[0]).toMatchObject({
      id: 2,
      hasStock: false,
      availabilityStatus: 'OUT_OF_STOCK',
    });
  });
});
