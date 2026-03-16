import { BadRequestException } from '@nestjs/common';
import { PurchaseStatus } from '@prisma/client';

import { PurchasesService } from '../../../../src/modules/purchases/application/purchases.service';

describe('PurchasesService', () => {
  const repository = {
    findActiveSupplierById: jest.fn(),
    findActiveUserById: jest.fn(),
    findActiveSkusByIds: jest.fn(),
    createPurchase: jest.fn(),
    findPurchaseByRequestKey: jest.fn(),
    countPurchases: jest.fn(),
    findPurchases: jest.fn(),
    findPurchaseById: jest.fn(),
    findPurchaseForStatusUpdate: jest.fn(),
    receivePurchase: jest.fn(),
    cancelPurchase: jest.fn(),
  };

  let service: PurchasesService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    repository.findPurchaseByRequestKey.mockResolvedValue(null);
    service = new PurchasesService(repository as any);
  });

  it('returns the existing purchase when the same idempotency key is retried', async () => {
    repository.findActiveSupplierById.mockResolvedValue({ id: 3, active: true });
    repository.findActiveUserById.mockResolvedValue({ id: 8, active: true });
    repository.findPurchaseByRequestKey.mockResolvedValue({
      id: 88,
      status: PurchaseStatus.REGISTRADA,
    });

    const result = await service.create(
      {
        supplierId: 3,
        createdById: 8,
        items: [{ skuId: 10, quantity: 1, unitCost: 1.5 }],
      },
      { idempotencyKey: 'purchase-key-001' },
    );

    expect(repository.createPurchase).not.toHaveBeenCalled();
    expect(result).toEqual({ id: 88, status: PurchaseStatus.REGISTRADA });
  });

  it('receives a purchase once and uses explicit actor id', async () => {
    repository.findPurchaseForStatusUpdate.mockResolvedValue({
      id: 4,
      status: PurchaseStatus.REGISTRADA,
      createdById: 1,
      notes: 'Compra inicial',
      items: [{ skuId: 10, quantity: 3 }],
    });
    repository.receivePurchase.mockResolvedValue({
      id: 4,
      status: PurchaseStatus.RECIBIDA,
    });

    await service.updateStatus(
      4,
      {
        status: PurchaseStatus.RECIBIDA,
        reason: 'Proveedor entrega completa',
      },
      8,
    );

    expect(repository.receivePurchase).toHaveBeenCalledWith(4, {
      actorId: 8,
      currentNotes: 'Compra inicial',
      reason: 'Proveedor entrega completa',
      items: [{ skuId: 10, quantity: 3 }],
    });
  });

  it('merges repeated purchase items when the unitCost matches', async () => {
    repository.findActiveSupplierById.mockResolvedValue({ id: 3, active: true });
    repository.findActiveUserById.mockResolvedValue({ id: 8, active: true });
    repository.findActiveSkusByIds.mockResolvedValue([{ id: 10 }]);
    repository.createPurchase.mockResolvedValue({
      id: 44,
      status: PurchaseStatus.REGISTRADA,
    });

    await service.create({
      supplierId: 3,
      createdById: 8,
      items: [
        { skuId: 10, quantity: 2, unitCost: 1.5 },
        { skuId: 10, quantity: 4, unitCost: 1.5 },
      ],
    });

    expect(repository.createPurchase).toHaveBeenCalledWith({
      supplierId: 3,
      createdById: 8,
      requestKey: null,
      notes: null,
      items: [{ skuId: 10, quantity: 6, unitCost: 1.5 }],
    });
  });

  it('rejects repeated purchase items with different unitCost', async () => {
    repository.findActiveSupplierById.mockResolvedValue({ id: 3, active: true });
    repository.findActiveUserById.mockResolvedValue({ id: 8, active: true });

    await expect(
      service.create({
        supplierId: 3,
        createdById: 8,
        items: [
          { skuId: 10, quantity: 2, unitCost: 1.5 },
          { skuId: 10, quantity: 1, unitCost: 2.25 },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(repository.createPurchase).not.toHaveBeenCalled();
  });

  it('rejects receiving a purchase that is no longer in REGISTRADA', async () => {
    repository.findPurchaseForStatusUpdate.mockResolvedValue({
      id: 4,
      status: PurchaseStatus.RECIBIDA,
      createdById: 1,
      notes: null,
      items: [{ skuId: 10, quantity: 3 }],
    });

    await expect(
      service.updateStatus(4, {
        status: PurchaseStatus.RECIBIDA,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(repository.receivePurchase).not.toHaveBeenCalled();
  });
});
