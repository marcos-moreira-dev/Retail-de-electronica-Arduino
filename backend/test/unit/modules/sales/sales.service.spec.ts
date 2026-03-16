import { BadRequestException } from '@nestjs/common';
import { MovementType, SaleStatus } from '@prisma/client';

import { SalesService } from '../../../../src/modules/sales/application/sales.service';

describe('SalesService', () => {
  const repository = {
    findActiveUserById: jest.fn(),
    findActiveCustomerById: jest.fn(),
    findOrderWithSaleById: jest.fn(),
    findActiveSkusByIds: jest.fn(),
    createSale: jest.fn(),
    findSaleByRequestKey: jest.fn(),
    countSales: jest.fn(),
    findSales: jest.fn(),
    findSaleById: jest.fn(),
    findSaleForClosing: jest.fn(),
    groupStockBySkuIds: jest.fn(),
    closeSale: jest.fn(),
    closeSaleWithInventoryProtection: jest.fn(),
    createPayment: jest.fn(),
    findPaymentByRequestKey: jest.fn(),
  };

  let service: SalesService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    repository.findSaleByRequestKey.mockResolvedValue(null);
    repository.findPaymentByRequestKey.mockResolvedValue(null);
    service = new SalesService(repository as any);
  });

  it('returns the existing sale when the same idempotency key is retried', async () => {
    repository.findActiveUserById.mockResolvedValue({ id: 1, active: true });
    repository.findSaleByRequestKey.mockResolvedValue({
      id: 44,
      status: SaleStatus.ABIERTA,
    });

    const result = await service.create(
      {
        createdById: 1,
        items: [{ skuId: 5, quantity: 1, unitPrice: 10, discount: 0 }],
      } as any,
      { idempotencyKey: 'sale-key-001' },
    );

    expect(repository.createSale).not.toHaveBeenCalled();
    expect(result).toEqual({ id: 44, status: SaleStatus.ABIERTA });
  });

  it('returns the current sale when the same payment key is retried', async () => {
    repository.findSaleById.mockResolvedValue({ id: 9, payments: [] });
    repository.findPaymentByRequestKey.mockResolvedValue({ id: 31, saleId: 9 });

    const result = await service.addPayment(
      9,
      {
        method: 'TRANSFERENCIA',
        amount: 5,
      } as any,
      { idempotencyKey: 'payment-key-001' },
    );

    expect(repository.createPayment).not.toHaveBeenCalled();
    expect(result).toEqual({ id: 9, payments: [] });
  });

  it('rejects closing a sale that already generated inventory movements', async () => {
    repository.findSaleForClosing.mockResolvedValue({
      id: 9,
      status: SaleStatus.ABIERTA,
      notes: null,
      createdById: 1,
      items: [{ skuId: 5, quantity: 1 }],
      movements: [{ id: 77, type: MovementType.SALIDA, quantity: 1 }],
    });

    await expect(
      service.updateStatus(9, {
        status: SaleStatus.CERRADA,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(repository.closeSaleWithInventoryProtection).not.toHaveBeenCalled();
  });

  it('stops sale closing when stock is insufficient', async () => {
    repository.findSaleForClosing.mockResolvedValue({
      id: 9,
      status: SaleStatus.ABIERTA,
      notes: 'Venta mostrador',
      createdById: 1,
      items: [{ skuId: 5, quantity: 3 }],
      movements: [],
    });
    repository.groupStockBySkuIds.mockResolvedValue([
      { skuId: 5, type: MovementType.ENTRADA, _sum: { quantity: 2 } },
    ]);

    await expect(
      service.updateStatus(9, {
        status: SaleStatus.CERRADA,
        reason: 'Cliente retira',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(repository.closeSaleWithInventoryProtection).not.toHaveBeenCalled();
  });

  it('delegates final stock check and close to the protected repository flow', async () => {
    repository.findSaleForClosing.mockResolvedValue({
      id: 9,
      status: SaleStatus.ABIERTA,
      notes: 'Venta mostrador',
      createdById: 1,
      items: [{ skuId: 5, quantity: 2 }],
      movements: [],
    });
    repository.groupStockBySkuIds.mockResolvedValue([
      { skuId: 5, type: MovementType.ENTRADA, _sum: { quantity: 5 } },
    ]);
    repository.closeSaleWithInventoryProtection.mockResolvedValue({
      id: 9,
      status: SaleStatus.CERRADA,
    });

    await service.updateStatus(9, {
      status: SaleStatus.CERRADA,
      reason: 'Cliente retira',
    });

    expect(repository.closeSaleWithInventoryProtection).toHaveBeenCalledWith(
      9,
      expect.objectContaining({
        expectedStatus: SaleStatus.ABIERTA,
        createdById: 1,
        notes: 'Venta mostrador\n[CERRADA] Cliente retira',
      }),
    );
  });
});
