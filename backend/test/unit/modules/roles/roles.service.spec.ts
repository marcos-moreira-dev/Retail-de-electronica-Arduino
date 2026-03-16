import { RolesService } from '../../../../src/modules/roles/application/roles.service';

describe('RolesService', () => {
  const repository = {
    findAll: jest.fn(),
  };

  let service: RolesService;

  beforeEach(() => {
    repository.findAll.mockReset();
    service = new RolesService(repository as any);
  });

  it('applies role sort whitelist in application layer', async () => {
    repository.findAll.mockResolvedValue([]);

    await service.findAll({
      sort: 'createdAt',
      order: 'desc',
    });

    expect(repository.findAll).toHaveBeenCalledWith({
      createdAt: 'desc',
    });
  });
});
