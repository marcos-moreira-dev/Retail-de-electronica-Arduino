import { BadRequestException } from '@nestjs/common';
import { MovementType, Prisma, ShippingType } from '@prisma/client';

import { StorefrontCheckoutService } from '../../../../src/modules/storefront/application/storefront-checkout.service';

describe('StorefrontCheckoutService', () => {
  const repository = {
    findPublishedSkusByIds: jest.fn(),
    groupStockBySkuIds: jest.fn(),
    groupReservedQuantitiesBySkuIds: jest.fn(),
  };
  const simulationStore = {
    save: jest.fn(),
    findById: jest.fn(),
  };
  const renderer = {
    renderHtml: jest.fn(),
    renderPdf: jest.fn(),
  };

  let service: StorefrontCheckoutService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new StorefrontCheckoutService(
      repository as any,
      simulationStore as any,
      renderer as any,
    );
  });

  it('rejects simulation when reservations exhaust the available stock', async () => {
    repository.findPublishedSkusByIds.mockResolvedValue([
      {
        id: 10,
        skuCode: 'ARD-UNO-R3',
        referencePrice: new Prisma.Decimal(19.9),
        product: {
          name: 'Arduino Uno R3',
        },
      },
    ]);
    repository.groupStockBySkuIds.mockResolvedValue([
      { skuId: 10, type: MovementType.ENTRADA, _sum: { quantity: 3 } },
    ]);
    repository.groupReservedQuantitiesBySkuIds.mockResolvedValue([
      { skuId: 10, _sum: { quantity: 2 } },
    ]);

    await expect(
      service.simulateCheckout({
        customerName: 'Marcos Moreira',
        contactPhone: '0999999999',
        shippingType: ShippingType.RETIRO,
        items: [{ skuId: 10, quantity: 2 }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(renderer.renderHtml).not.toHaveBeenCalled();
    expect(renderer.renderPdf).not.toHaveBeenCalled();
    expect(simulationStore.save).not.toHaveBeenCalled();
  });
});
