import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcrypt';
import request from 'supertest';

import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';
import { createAdminFlowPrismaMock } from './helpers/create-admin-flow-prisma.mock';

describe('Admin RBAC (e2e)', () => {
  let app: INestApplication;

  async function loginAs(username: 'admin' | 'vendedor' | 'bodega') {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        username,
        password: '123456',
      })
      .expect(200);

    return response.body.data.accessToken as string;
  }

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.PORT = '3103';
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

  it('enforces ADMIN, VENDEDOR and BODEGA permissions across admin modules', async () => {
    const adminToken = await loginAs('admin');
    const vendorToken = await loginAs('vendedor');
    const warehouseToken = await loginAs('bodega');

    await request(app.getHttpServer())
      .get('/api/v1/roles')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/dashboard/alerts')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/roles')
      .set('Authorization', `Bearer ${vendorToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/dashboard/alerts')
      .set('Authorization', `Bearer ${vendorToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/inventory/stock')
      .set('Authorization', `Bearer ${vendorToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({
        customerId: 10,
        notes: 'Venta permitida para vendedor',
        items: [{ skuId: 100, quantity: 1, unitPrice: 12, discount: 0 }],
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/purchases')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({
        supplierId: 20,
        notes: 'Compra no permitida para vendedor',
        items: [{ skuId: 100, quantity: 1, unitCost: 8.5 }],
      })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/inventory/adjustments')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({
        skuId: 100,
        quantity: 1,
        reason: 'Intento sin permiso',
      })
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/inventory/stock')
      .set('Authorization', `Bearer ${warehouseToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/purchases')
      .set('Authorization', `Bearer ${warehouseToken}`)
      .send({
        supplierId: 20,
        notes: 'Compra permitida para bodega',
        items: [{ skuId: 100, quantity: 1, unitCost: 8.5 }],
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/inventory/adjustments')
      .set('Authorization', `Bearer ${warehouseToken}`)
      .send({
        skuId: 100,
        quantity: 1,
        reason: 'Ajuste permitido para bodega',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${warehouseToken}`)
      .send({
        customerId: 10,
        notes: 'Venta no permitida para bodega',
        items: [{ skuId: 100, quantity: 1, unitPrice: 12, discount: 0 }],
      })
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/audit/logs')
      .set('Authorization', `Bearer ${warehouseToken}`)
      .expect(403);
  });
});
