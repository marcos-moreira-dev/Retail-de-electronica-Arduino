import { BadRequestException } from '@nestjs/common';

import { ProductsService } from '../../../../src/modules/catalog/application/products.service';

describe('ProductsService', () => {
  const repository = {
    findCategoryById: jest.fn(),
    count: jest.fn(),
    findMany: jest.fn(),
    findById: jest.fn(),
    findRawById: jest.fn(),
    findByIdWithCategory: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };

  let service: ProductsService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    service = new ProductsService(repository as any);
  });

  it('rejects publishing a product when its category is not published', async () => {
    repository.findByIdWithCategory.mockResolvedValue({
      id: 5,
      active: true,
      published: false,
      category: {
        id: 2,
        active: true,
        published: false,
      },
    });

    await expect(service.setPublished(5, true)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('deactivates and unpublishes a published product in one update', async () => {
    repository.findRawById.mockResolvedValue({
      id: 9,
      active: true,
      published: true,
    });
    repository.update.mockResolvedValue({
      id: 9,
      active: false,
      published: false,
    });

    await service.setActive(9, false);

    expect(repository.update).toHaveBeenCalledWith(9, {
      active: false,
      published: false,
    });
  });
});
