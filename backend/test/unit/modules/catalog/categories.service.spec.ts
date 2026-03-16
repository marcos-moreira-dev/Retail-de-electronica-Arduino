import { CategoriesService } from '../../../../src/modules/catalog/application/categories.service';

describe('CategoriesService', () => {
  const repository = {
    count: jest.fn(),
    findMany: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };

  let service: CategoriesService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    service = new CategoriesService(repository as any);
  });

  it('resolves category sort inside application layer before calling repository', async () => {
    repository.count.mockResolvedValue(0);
    repository.findMany.mockResolvedValue([]);

    await service.findAll({
      page: 1,
      limit: 10,
      sort: 'published',
      order: 'desc',
    });

    expect(repository.findMany).toHaveBeenCalledWith({}, 0, 10, {
      published: 'desc',
    });
  });
});
