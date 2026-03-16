import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcrypt';
import request from 'supertest';

import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';
import { createAdminFlowPrismaMock } from './helpers/create-admin-flow-prisma.mock';

describe('Admin flow (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.PORT = '3101';
    process.env.API_PREFIX = '/api/v1';
    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.STOREFRONT_CUSTOMER_JWT_SECRET = 'test-storefront-customer-secret';
    process.env.STOREFRONT_CUSTOMER_JWT_EXPIRES_IN = '30d';
    process.env.DATABASE_URL =
      'postgresql://arduino_user:arduino_pass@localhost:5433/arduino_store_test?schema=public';

    const passwordHash = bcrypt.hashSync('123456', 10);
    const prismaMock = createAdminFlowPrismaMock(passwordHash);
    const { AppModule } = await import('../src/app.module');

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock.prisma)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('covers purchase reception, stock, order, shipping, sale, return, audit and alerts', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        username: 'admin',
        password: '123456',
      })
      .expect(200);

    const accessToken = loginResponse.body.data.accessToken as string;
    const authHeader = { Authorization: `Bearer ${accessToken}` };

    const rolesResponse = await request(app.getHttpServer())
      .get('/api/v1/roles')
      .set(authHeader)
      .query({ sort: 'name', order: 'desc' })
      .expect(200);

    expect(rolesResponse.body.data.map((item: any) => item.name)).toEqual([
      'VENDEDOR',
      'BODEGA',
      'ADMIN',
    ]);

    const categoriesResponse = await request(app.getHttpServer())
      .get('/api/v1/categories')
      .set(authHeader)
      .query({ sort: 'name', order: 'asc', page: 1, size: 20 })
      .expect(200);

    expect(categoriesResponse.body.data.items.map((item: any) => item.name)).toEqual([
      'Placas',
      'Sensores',
    ]);

    const productsResponse = await request(app.getHttpServer())
      .get('/api/v1/products')
      .set(authHeader)
      .query({ sort: 'name', order: 'desc', page: 1, size: 20 })
      .expect(200);

    expect(productsResponse.body.data.items.map((item: any) => item.name)).toEqual([
      'Sensor HC-SR04',
      'Arduino Uno R3',
    ]);

    const skusResponse = await request(app.getHttpServer())
      .get('/api/v1/skus')
      .set(authHeader)
      .query({ sort: 'referencePrice', order: 'desc', page: 1, size: 20 })
      .expect(200);

    expect(skusResponse.body.data.items.map((item: any) => item.skuCode)).toEqual([
      'UNO-R3-ORIG',
      'HC-SR04-GEN',
    ]);

    const purchaseResponse = await request(app.getHttpServer())
      .post('/api/v1/purchases')
      .set(authHeader)
      .send({
        supplierId: 20,
        notes: 'Compra de reposicion para admin',
        items: [{ skuId: 100, quantity: 3, unitCost: 8.5 }],
      })
      .expect(201);

    const purchaseId = purchaseResponse.body.data.id as number;
    expect(purchaseResponse.body.data.status).toBe('REGISTRADA');

    const receivedPurchaseResponse = await request(app.getHttpServer())
      .patch(`/api/v1/purchases/${purchaseId}/status`)
      .set(authHeader)
      .send({
        status: 'RECIBIDA',
        reason: 'Proveedor entrega completa',
      })
      .expect(200);

    expect(receivedPurchaseResponse.body.data.status).toBe('RECIBIDA');
    expect(receivedPurchaseResponse.body.data.receivedAt).toEqual(
      expect.any(String),
    );

    const stockAfterPurchaseResponse = await request(app.getHttpServer())
      .get('/api/v1/inventory/stock')
      .set(authHeader)
      .expect(200);

    expect(stockAfterPurchaseResponse.body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          skuId: 100,
          stock: 3,
          belowMinStock: false,
        }),
      ]),
    );

    const orderResponse = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set(authHeader)
      .send({
        customerId: 10,
        channel: 'WHATSAPP',
        notes: 'Pedido administrativo simulado',
      })
      .expect(201);

    const orderId = orderResponse.body.data.id as number;
    expect(orderResponse.body.data.status).toBe('BORRADOR');

    const orderWithItemsResponse = await request(app.getHttpServer())
      .post(`/api/v1/orders/${orderId}/items`)
      .set(authHeader)
      .send({
        skuId: 100,
        quantity: 2,
        estimatedPrice: 12,
      })
      .expect(201);

    expect(orderWithItemsResponse.body.data.items[0]).toMatchObject({
      skuId: 100,
      quantity: 2,
    });

    const confirmedOrderResponse = await request(app.getHttpServer())
      .patch(`/api/v1/orders/${orderId}/status`)
      .set(authHeader)
      .send({
        status: 'CONFIRMADO',
        reason: 'Cliente aprueba la cotizacion',
      })
      .expect(200);

    expect(confirmedOrderResponse.body.data.status).toBe('CONFIRMADO');
    expect(confirmedOrderResponse.body.data.confirmedAt).toEqual(
      expect.any(String),
    );

    const createdShippingResponse = await request(app.getHttpServer())
      .post(`/api/v1/orders/${orderId}/shipping`)
      .set(authHeader)
      .send({
        type: 'ENVIO',
        address: 'Guayaquil, Alborada etapa 3',
        reference: 'Casa esquinera',
        contact: '0999999999',
      })
      .expect(201);

    expect(createdShippingResponse.body.data).toMatchObject({
      type: 'ENVIO',
      status: 'PENDIENTE',
    });

    const updatedShippingResponse = await request(app.getHttpServer())
      .patch(`/api/v1/orders/${orderId}/shipping`)
      .set(authHeader)
      .send({
        status: 'EN_RUTA',
      })
      .expect(200);

    expect(updatedShippingResponse.body.data.status).toBe('EN_RUTA');

    const saleResponse = await request(app.getHttpServer())
      .post('/api/v1/sales')
      .set(authHeader)
      .send({
        customerId: 10,
        orderId,
        notes: 'Venta derivada del pedido',
        items: [{ skuId: 100, quantity: 2, unitPrice: 12, discount: 0 }],
      })
      .expect(201);

    const saleId = saleResponse.body.data.id as number;
    expect(saleResponse.body.data.status).toBe('ABIERTA');

    const closedSaleResponse = await request(app.getHttpServer())
      .patch(`/api/v1/sales/${saleId}/status`)
      .set(authHeader)
      .send({
        status: 'CERRADA',
        reason: 'Venta entregada',
      })
      .expect(200);

    expect(closedSaleResponse.body.data.status).toBe('CERRADA');
    expect(closedSaleResponse.body.data.closedAt).toEqual(expect.any(String));

    const paidSaleResponse = await request(app.getHttpServer())
      .post(`/api/v1/sales/${saleId}/payments`)
      .set(authHeader)
      .send({
        method: 'TRANSFERENCIA',
        amount: 24,
        reference: 'TRX-ADMIN-001',
      })
      .expect(201);

    expect(paidSaleResponse.body.data.payments).toEqual([
      expect.objectContaining({
        method: 'TRANSFERENCIA',
        amount: '24',
      }),
    ]);

    const returnResponse = await request(app.getHttpServer())
      .post(`/api/v1/sales/${saleId}/returns`)
      .set(authHeader)
      .send({
        reasonCode: 'FALLA_TECNICA',
        reason: 'Un pin llega defectuoso',
        items: [{ skuId: 100, quantity: 1, condition: 'DEFECTUOSO' }],
      })
      .expect(201);

    expect(returnResponse.body.data).toMatchObject({
      saleId,
      reasonCode: 'FALLA_TECNICA',
    });

    const stockAfterReturnResponse = await request(app.getHttpServer())
      .get('/api/v1/inventory/stock')
      .set(authHeader)
      .expect(200);

    expect(stockAfterReturnResponse.body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          skuId: 100,
          stock: 2,
          belowMinStock: true,
        }),
      ]),
    );

    const movementsResponse = await request(app.getHttpServer())
      .get('/api/v1/inventory/movements')
      .set(authHeader)
      .query({ skuId: 100, page: 1, size: 20 })
      .expect(200);

    expect(movementsResponse.body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'ENTRADA',
          purchaseId,
          reasonCode: 'RECEPCION_COMPRA',
        }),
        expect.objectContaining({
          type: 'SALIDA',
          saleId,
          reasonCode: 'CIERRE_VENTA',
        }),
        expect.objectContaining({
          type: 'DEVOLUCION',
          returnId: returnResponse.body.data.id,
          reasonCode: 'DEVOLUCION_CLIENTE',
        }),
      ]),
    );

    const sortedMovementsResponse = await request(app.getHttpServer())
      .get('/api/v1/inventory/movements')
      .set(authHeader)
      .query({ skuId: 100, sort: 'quantity', order: 'asc', page: 1, size: 20 })
      .expect(200);

    expect(sortedMovementsResponse.body.data.items.map((item: any) => item.quantity)).toEqual([
      1,
      2,
      3,
    ]);

    const alertsResponse = await request(app.getHttpServer())
      .get('/api/v1/dashboard/alerts')
      .set(authHeader)
      .expect(200);

    expect(alertsResponse.body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'LOW_STOCK',
          entityId: 100,
        }),
      ]),
    );

    const auditLogsResponse = await request(app.getHttpServer())
      .get('/api/v1/audit/logs')
      .set(authHeader)
      .query({ page: 1, size: 20 })
      .expect(200);

    expect(auditLogsResponse.body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: 'purchase.create' }),
        expect.objectContaining({ action: 'purchase.status.update' }),
        expect.objectContaining({ action: 'order.create' }),
        expect.objectContaining({ action: 'order.status.update' }),
        expect.objectContaining({ action: 'sale.create' }),
        expect.objectContaining({ action: 'sale.status.update' }),
        expect.objectContaining({ action: 'sale.payment.add' }),
        expect.objectContaining({ action: 'return.create' }),
      ]),
    );

    const sortedAuditLogsResponse = await request(app.getHttpServer())
      .get('/api/v1/audit/logs')
      .set(authHeader)
      .query({ page: 1, size: 20, sort: 'createdAt', order: 'asc' })
      .expect(200);

    expect(sortedAuditLogsResponse.body.data.items[0].action).toBe(
      'purchase.create',
    );

    await request(app.getHttpServer())
      .get('/api/v1/audit/logs')
      .set(authHeader)
      .query({ sort: 'hackField', order: 'asc' })
      .expect(400);

    const secondReturnResponse = await request(app.getHttpServer())
      .post(`/api/v1/sales/${saleId}/returns`)
      .set(authHeader)
      .send({
        reasonCode: 'CAMBIO_DECISION',
        reason: 'Cliente cambia de idea',
        items: [{ skuId: 100, quantity: 1, condition: 'NUEVO' }],
      })
      .expect(201);

    const returnsListResponse = await request(app.getHttpServer())
      .get(`/api/v1/sales/${saleId}/returns`)
      .set(authHeader)
      .query({ page: 1, size: 20, sort: 'createdAt', order: 'asc' })
      .expect(200);

    expect(returnsListResponse.body.data.items.map((item: any) => item.id)).toEqual([
      returnResponse.body.data.id,
      secondReturnResponse.body.data.id,
    ]);
  });
});
