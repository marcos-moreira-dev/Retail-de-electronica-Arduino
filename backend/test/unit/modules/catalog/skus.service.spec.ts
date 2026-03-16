import { BadRequestException } from '@nestjs/common';

import { SkusService } from '../../../../src/modules/catalog/application/skus.service';

describe('SkusService', () => {
  const repository = {
    findProductByIdWithCategory: jest.fn(),
    count: jest.fn(),
    findMany: jest.fn(),
    findById: jest.fn(),
    findRawById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };

  let service: SkusService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    service = new SkusService(repository as any);
  });

  it('rejects creating a published SKU under an unpublished product', async () => {
    repository.findProductByIdWithCategory.mockResolvedValue({
      id: 3,
      active: true,
      published: false,
      category: {
        id: 1,
        active: true,
        published: true,
      },
    });

    await expect(
      service.create({
        productId: 3,
        skuCode: 'ARD-UNO-1',
        published: true,
      } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('rejects publishing a SKU when product hierarchy is not fully published', async () => {
    repository.findById.mockResolvedValue({
      id: 7,
      active: true,
      published: false,
      product: {
        id: 3,
        active: true,
        published: false,
        category: {
          id: 1,
          active: true,
          published: true,
        },
      },
    });

    await expect(service.setPublished(7, true)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.update).not.toHaveBeenCalled();
  });
});
