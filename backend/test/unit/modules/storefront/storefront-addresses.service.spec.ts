import { NotFoundException } from '@nestjs/common';

import { StorefrontAddressesService } from '../../../../src/modules/storefront/application/storefront-addresses.service';

describe('StorefrontAddressesService', () => {
  const repository = {
    findActiveAccountById: jest.fn(),
    listActiveAddressesByCustomerId: jest.fn(),
    createAddress: jest.fn(),
    updateAddress: jest.fn(),
    setPreferredAddress: jest.fn(),
    deactivateAddress: jest.fn(),
  };

  let service: StorefrontAddressesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new StorefrontAddressesService(repository as any);
  });

  it('lists active addresses for the storefront customer', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
    });
    repository.listActiveAddressesByCustomerId.mockResolvedValue([
      {
        id: 1,
        label: 'Casa',
        recipientName: 'Marcos Moreira',
        phone: '0999999999',
        address: 'Guayaquil, Alborada etapa 3',
        reference: 'Casa esquinera',
        preferred: true,
        active: true,
        createdAt: new Date('2026-03-06T22:00:00.000Z'),
        updatedAt: new Date('2026-03-06T22:10:00.000Z'),
      },
    ]);

    const result = await service.listMyAddresses(4);

    expect(repository.listActiveAddressesByCustomerId).toHaveBeenCalledWith(10);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 1,
      label: 'Casa',
      preferred: true,
    });
  });

  it('creates a preferred address for the storefront customer', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
    });
    repository.createAddress.mockResolvedValue({
      id: 2,
      label: 'Trabajo',
      recipientName: null,
      phone: '0988888888',
      address: 'Guayaquil, Kennedy Norte',
      reference: null,
      preferred: true,
      active: true,
      createdAt: new Date('2026-03-06T22:15:00.000Z'),
      updatedAt: new Date('2026-03-06T22:15:00.000Z'),
    });

    const result = await service.createMyAddress(4, {
      label: '  Trabajo  ',
      phone: '0988888888',
      address: '  Guayaquil, Kennedy Norte  ',
      preferred: true,
    });

    expect(repository.createAddress).toHaveBeenCalledWith(10, {
      label: 'Trabajo',
      recipientName: null,
      phone: '0988888888',
      address: 'Guayaquil, Kennedy Norte',
      reference: null,
      preferred: true,
    });
    expect(result).toMatchObject({
      id: 2,
      label: 'Trabajo',
      preferred: true,
    });
  });

  it('throws when trying to set preferred on an unknown address', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
    });
    repository.setPreferredAddress.mockResolvedValue(null);

    await expect(service.setPreferredAddress(4, 999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
