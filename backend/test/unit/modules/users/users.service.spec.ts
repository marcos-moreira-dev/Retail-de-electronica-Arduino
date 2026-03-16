import { UsersService } from '../../../../src/modules/users/application/users.service';

describe('UsersService', () => {
  const repository = {
    count: jest.fn(),
    findMany: jest.fn(),
    findById: jest.fn(),
    findRawById: jest.fn(),
    findRoleById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };

  let service: UsersService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    service = new UsersService(repository as any);
  });

  it('increments sessionVersion when rotating the password', async () => {
    repository.findRawById.mockResolvedValue({ id: 5, active: true });
    repository.update.mockResolvedValue({ id: 5 });

    await service.update(5, {
      password: 'nueva-clave-1234',
    });

    expect(repository.update).toHaveBeenCalledWith(
      5,
      expect.objectContaining({
        passwordHash: expect.any(String),
        sessionVersion: {
          increment: 1,
        },
      }),
    );
  });

  it('increments sessionVersion when disabling a user account', async () => {
    repository.findRawById.mockResolvedValue({ id: 7, active: true });
    repository.update.mockResolvedValue({ id: 7, active: false });

    await service.setActive(7, false);

    expect(repository.update).toHaveBeenCalledWith(7, {
      active: false,
      sessionVersion: {
        increment: 1,
      },
    });
  });

  it('does not force enum filtering when the search text is not a role name', async () => {
    repository.count.mockResolvedValue(0);
    repository.findMany.mockResolvedValue([]);

    await service.findAll({ search: 'Nicolas', page: 1, limit: 10 });

    expect(repository.count).toHaveBeenCalledWith({
      OR: [
        { name: { contains: 'Nicolas', mode: 'insensitive' } },
        { username: { contains: 'Nicolas', mode: 'insensitive' } },
      ],
    });
  });

  it('keeps role filtering when the search text matches a valid role name', async () => {
    repository.count.mockResolvedValue(0);
    repository.findMany.mockResolvedValue([]);

    await service.findAll({ search: 'admin', page: 1, limit: 10 });

    expect(repository.count).toHaveBeenCalledWith({
      OR: [
        { name: { contains: 'admin', mode: 'insensitive' } },
        { username: { contains: 'admin', mode: 'insensitive' } },
        { role: { name: { equals: 'ADMIN' } } },
      ],
    });
  });
});
