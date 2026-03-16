import { AuditService } from '../../../../src/modules/audit/application/audit.service';

describe('AuditService', () => {
  const repository = {
    create: jest.fn(),
    count: jest.fn(),
    findMany: jest.fn(),
    findById: jest.fn(),
  };

  const logger = {
    warn: jest.fn(),
    error: jest.fn(),
  };

  let service: AuditService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    logger.warn.mockReset();
    logger.error.mockReset();
    service = new AuditService(repository as any, logger as any);
  });

  it('swallows audit write failures and logs the incident', async () => {
    const error = new Error('db down');
    repository.create.mockRejectedValue(error);

    await expect(
      service.record({
        module: 'sales',
        action: 'sale.close',
        entityType: 'sale',
        entityId: 5,
        summary: 'Venta cerrada',
        requestId: 'req-1',
        userId: 1,
      }),
    ).resolves.toBeUndefined();

    expect(logger.warn).toHaveBeenCalledWith('Audit log write failed', {
      module: 'sales',
      action: 'sale.close',
      entityType: 'sale',
      entityId: 5,
      requestId: 'req-1',
      userId: 1,
    });
    expect(logger.error).toHaveBeenCalledWith(
      'Audit log write failed details',
      error,
    );
  });

  it('passes resolved filters and orderBy to repository in findAll', async () => {
    repository.count.mockResolvedValue(0);
    repository.findMany.mockResolvedValue([]);

    await service.findAll({
      module: ' inventory ',
      requestId: ' req-2 ',
      page: 1,
      limit: 10,
      sort: 'module',
      order: 'asc',
    });

    expect(repository.findMany).toHaveBeenCalledWith(
      {
        module: 'inventory',
        requestId: 'req-2',
      },
      0,
      10,
      { module: 'asc' },
    );
  });
});
