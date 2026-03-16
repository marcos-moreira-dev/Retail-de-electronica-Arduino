import { ReturnsService } from '../../../../src/modules/returns/application/returns.service';

describe('ReturnsService', () => {
  const repository = {
    findActiveUserById: jest.fn(),
    findSaleById: jest.fn(),
    findSaleWithReturnsById: jest.fn(),
    groupReturnedQuantitiesBySale: jest.fn(),
    findActiveSkusByIds: jest.fn(),
    createReturnWithMovements: jest.fn(),
    findReturnByRequestKey: jest.fn(),
    countReturns: jest.fn(),
    findReturns: jest.fn(),
    findReturnById: jest.fn(),
  };

  let service: ReturnsService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    repository.findReturnByRequestKey.mockResolvedValue(null);
    service = new ReturnsService(repository as any);
  });

  it('returns the existing return when the same idempotency key is retried', async () => {
    repository.findActiveUserById.mockResolvedValue({ id: 1, active: true });
    repository.findSaleWithReturnsById.mockResolvedValue({
      id: 15,
      status: 'CERRADA',
      items: [{ skuId: 5, quantity: 2 }],
      returns: [],
    });
    repository.findReturnByRequestKey.mockResolvedValue({ id: 77, saleId: 15 });

    const result = await service.createForSale(
      15,
      {
        createdById: 1,
        items: [{ skuId: 5, quantity: 1 }],
      } as any,
      { idempotencyKey: 'return-key-001' },
    );

    expect(repository.createReturnWithMovements).not.toHaveBeenCalled();
    expect(result).toEqual({ id: 77, saleId: 15 });
  });

  it('resolves return sort before repository query', async () => {
    repository.findSaleById.mockResolvedValue({ id: 15 });
    repository.countReturns.mockResolvedValue(0);
    repository.findReturns.mockResolvedValue([]);

    await service.findBySale(15, {
      page: 1,
      limit: 10,
      sort: 'reasonCode',
      order: 'asc',
    });

    expect(repository.findReturns).toHaveBeenCalledWith(
      { saleId: 15 },
      1,
      10,
      { reasonCode: 'asc' },
    );
  });
});
