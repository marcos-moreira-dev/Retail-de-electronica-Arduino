import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcrypt';
import request from 'supertest';

import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';
import { createAdminFlowPrismaMock } from './helpers/create-admin-flow-prisma.mock';

describe('Admin negative flow (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.PORT = '3102';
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

  it('rejects repeated purchase reception, invalid transitions and stock violations', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        username: 'admin',
        password: '123456',
      })
      .expect(200);

    const accessToken = loginResponse.body.data.accessToken as string;
    const authHeader = { Authorization: `Bearer ${accessToken}` };

    const purchaseResponse = await request(app.getHttpServer())
      .post('/api/v1/purchases')
      .set(authHeader)
      .send({
        supplierId: 20,
        notes: 'Compra para pruebas negativas',
        items: [{ skuId: 100, quantity: 2, unitCost: 8.5 }],
      })
      .expect(201);

    const purchaseId = purchaseResponse.body.data.id as number;

    await request(app.getHttpServer())
      .patch(`/api/v1/purchases/${purchaseId}/status`)
      .set(authHeader)
      .send({
        status: 'RECIBIDA',
        reason: 'Primera recepcion valida',
      })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/purchases/${purchaseId}/status`)
      .set(authHeader)
      .send({
        status: 'RECIBIDA',
        reason: 'Intento duplicado',
      })
      .expect(400);

    const lowStockOrderResponse = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set(authHeader)
      .send({
        customerId: 10,
        channel: 'WHATSAPP',
        notes: 'Pedido sin stock suficiente',
      })
      .expect(201);

    const lowStockOrderId = lowStockOrderResponse.body.data.id as number;

    await request(app.getHttpServer())
      .post(`/api/v1/orders/${lowStockOrderId}/items`)
      .set(authHeader)
      .send({
        skuId: 101,
        quantity: 4,
        estimatedPrice: 5,
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${lowStockOrderId}/status`)
      .set(authHeader)
      .send({
        status: 'CONFIRMADO',
      })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${lowStockOrderId}/status`)
      .set(authHeader)
      .send({
        status: 'ENTREGADO',
      })
      .expect(400);

    const shippingOrderResponse = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set(authHeader)
      .send({
        customerId: 10,
        channel: 'WHATSAPP',
        notes: 'Pedido para envio invalido',
      })
      .expect(201);

    const shippingOrderId = shippingOrderResponse.body.data.id as number;

    await request(app.getHttpServer())
      .post(`/api/v1/orders/${shippingOrderId}/items`)
      .set(authHeader)
      .send({
        skuId: 100,
        quantity: 1,
        estimatedPrice: 12,
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${shippingOrderId}/status`)
      .set(authHeader)
      .send({
        status: 'CONFIRMADO',
      })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/orders/${shippingOrderId}/shipping`)
      .set(authHeader)
      .send({
        type: 'ENVIO',
        address: 'Guayaquil, Sauces 6',
        reference: 'Conjunto',
        contact: '0999999999',
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${shippingOrderId}/shipping`)
      .set(authHeader)
      .send({
        status: 'ENTREGADO',
      })
      .expect(400);

    const noStockSaleResponse = await request(app.getHttpServer())
      .post('/api/v1/sales')
      .set(authHeader)
      .send({
        customerId: 10,
        notes: 'Venta sin stock',
        items: [{ skuId: 101, quantity: 2, unitPrice: 5, discount: 0 }],
      })
      .expect(201);

    const noStockSaleId = noStockSaleResponse.body.data.id as number;

    await request(app.getHttpServer())
      .patch(`/api/v1/sales/${noStockSaleId}/status`)
      .set(authHeader)
      .send({
        status: 'CERRADA',
      })
      .expect(400);

    const openSaleResponse = await request(app.getHttpServer())
      .post('/api/v1/sales')
      .set(authHeader)
      .send({
        customerId: 10,
        notes: 'Venta abierta',
        items: [{ skuId: 100, quantity: 1, unitPrice: 12, discount: 0 }],
      })
      .expect(201);

    const openSaleId = openSaleResponse.body.data.id as number;

    await request(app.getHttpServer())
      .post(`/api/v1/sales/${openSaleId}/returns`)
      .set(authHeader)
      .send({
        reasonCode: 'FALLA_TECNICA',
        reason: 'Intento antes del cierre',
        items: [{ skuId: 100, quantity: 1, condition: 'DEFECTUOSO' }],
      })
      .expect(400);
  });
});
