import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MovementType, Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { configureApp } from '../src/app.setup';
import { ERROR_CODES } from '../src/common/constants/error-codes';
import { StorefrontGoogleIdentityService } from '../src/modules/storefront/infrastructure/storefront-google-identity.service';
import { PrismaService } from '../src/prisma/prisma.service';

type MockUser = {
  id: number;
  roleId: number;
  name: string;
  username: string;
  passwordHash: string;
  active: boolean;
  role: {
    name: string;
  };
  createdAt: Date;
  updatedAt: Date;
};

describe('App (e2e)', () => {
  let app: INestApplication;

  const passwordHash = bcrypt.hashSync('123456', 10);
  const adminUser: MockUser = {
    id: 1,
    roleId: 1,
    name: 'Admin Principal',
    username: 'admin',
    passwordHash,
    active: true,
    role: { name: 'ADMIN' },
    createdAt: new Date('2026-03-05T00:00:00.000Z'),
    updatedAt: new Date('2026-03-05T00:00:00.000Z'),
  };

  const storefrontCategory = {
    id: 10,
    name: 'Sensores',
    description: 'Sensores para proyectos Arduino',
    products: [{ id: 50 }],
  };

  const storefrontProduct = {
    id: 50,
    name: 'Sensor ultrasónico HC-SR04',
    description: 'Medicion de distancia para prototipos',
    category: {
      id: 10,
      name: 'Sensores',
      description: 'Sensores para proyectos Arduino',
    },
    skus: [
      {
        id: 100,
        skuCode: 'HC-SR04-ORIG',
        brand: 'ElectroMakers',
        version: 'v2',
        isOriginal: true,
        voltage: '5V',
        referencePrice: new Prisma.Decimal(3.5),
        minStock: 2,
      },
      {
        id: 101,
        skuCode: 'HC-SR04-COMP',
        brand: 'MakerLab',
        version: 'compatible',
        isOriginal: false,
        voltage: '5V',
        referencePrice: new Prisma.Decimal(2.8),
        minStock: 1,
      },
    ],
  };

  const checkoutSkus = storefrontProduct.skus.map((sku) => ({
    ...sku,
    product: {
      id: storefrontProduct.id,
      name: storefrontProduct.name,
      active: true,
      published: true,
      category: {
        id: storefrontCategory.id,
        name: storefrontCategory.name,
        active: true,
        published: true,
      },
    },
  }));

  const dashboardSales = [
    {
      id: 900,
      customerId: 501,
      customer: {
        id: 501,
        fullName: 'Cliente Demo',
      },
      order: {
        id: 700,
        channel: 'WHATSAPP',
      },
      items: [
        {
          quantity: 2,
          unitPrice: new Prisma.Decimal(3.5),
          discount: new Prisma.Decimal(0),
        },
      ],
      payments: [
        {
          method: 'EFECTIVO',
          amount: new Prisma.Decimal(7),
        },
      ],
      returns: [],
      createdAt: new Date('2026-03-05T10:00:00.000Z'),
      closedAt: new Date('2026-03-05T11:00:00.000Z'),
    },
    {
      id: 901,
      customerId: null,
      customer: null,
      order: null,
      items: [
        {
          quantity: 1,
          unitPrice: new Prisma.Decimal(5),
          discount: new Prisma.Decimal(1),
        },
      ],
      payments: [
        {
          method: 'TARJETA',
          amount: new Prisma.Decimal(2),
        },
      ],
      returns: [{ id: 1, reasonCode: 'FALLA_TECNICA' }],
      createdAt: new Date('2026-03-04T10:00:00.000Z'),
      closedAt: new Date('2026-03-04T11:00:00.000Z'),
    },
  ];

  const dashboardOrders = [
    {
      id: 700,
      channel: 'WHATSAPP',
      status: 'ENTREGADO',
      confirmedAt: new Date('2026-03-05T08:00:00.000Z'),
      deliveredAt: new Date('2026-03-05T20:00:00.000Z'),
      sale: { id: 900 },
      shipping: {
        id: 1,
        type: 'ENVIO',
      },
    },
    {
      id: 701,
      channel: 'MOSTRADOR',
      status: 'CONFIRMADO',
      confirmedAt: new Date('2026-03-05T09:00:00.000Z'),
      deliveredAt: null,
      sale: null,
      shipping: {
        id: 2,
        type: 'RETIRO',
      },
    },
  ];

  const dashboardPurchases = [
    {
      id: 800,
      status: 'RECIBIDA',
      createdAt: new Date('2026-03-01T00:00:00.000Z'),
      receivedAt: new Date('2026-03-03T00:00:00.000Z'),
      supplier: {
        id: 1,
        name: 'Proveedor Demo',
      },
      items: [],
    },
    {
      id: 801,
      status: 'REGISTRADA',
      createdAt: new Date('2026-03-05T00:00:00.000Z'),
      receivedAt: null,
      supplier: {
        id: 2,
        name: 'Proveedor Pendiente',
      },
      items: [],
    },
  ];

  let storefrontCustomer = {
    id: 600,
    fullName: 'Marcos Moreira',
    email: 'marcos@example.com',
    phone: null as string | null,
    address: null as string | null,
    active: true,
  };

  let storefrontAddressesState: Array<{
    id: number;
    customerId: number;
    label: string | null;
    recipientName: string | null;
    phone: string | null;
    address: string;
    reference: string | null;
    preferred: boolean;
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  let nextStorefrontAddressId = 1600;

  const buildStorefrontCustomerRecord = () => ({
    ...storefrontCustomer,
    addresses: [...storefrontAddressesState]
      .filter((address) => address.active)
      .sort((left, right) => {
        if (left.preferred !== right.preferred) {
          return Number(right.preferred) - Number(left.preferred);
        }

        return right.updatedAt.getTime() - left.updatedAt.getTime();
      }),
  });

  let storefrontAccount = {
    id: 700,
    customerId: storefrontCustomer.id,
    provider: 'GOOGLE',
    providerSubject: 'google-sub-700',
    email: 'marcos@example.com',
    emailVerified: true,
    avatarUrl: 'https://example.com/avatar.png',
    active: true,
    lastLoginAt: new Date('2026-03-06T22:00:00.000Z'),
    customer: buildStorefrontCustomerRecord(),
  };

  let storefrontCartItemsState: Array<{
    skuId: number;
    quantity: number;
    unitPriceSnapshot: Prisma.Decimal | null;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  let storefrontWebOrdersState: any[] = [];
  let nextStorefrontWebOrderId = 1200;

  const buildStorefrontCartRecord = () => ({
    id: 950,
    customerAccountId: storefrontAccount.id,
    createdAt: new Date('2026-03-06T22:00:00.000Z'),
    updatedAt: new Date('2026-03-06T22:00:00.000Z'),
    items: storefrontCartItemsState.map((item, index) => ({
      id: index + 1,
      cartId: 950,
      skuId: item.skuId,
      quantity: item.quantity,
      unitPriceSnapshot: item.unitPriceSnapshot,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      sku: checkoutSkus.find((sku) => sku.id === item.skuId),
    })),
  });

  const buildStorefrontWebOrder = (input: {
    id: number;
    publicCode: string;
    notes: string | null;
    createdAt: Date;
    checkoutPlacedAt: Date;
    confirmedAt: Date;
    shipping: {
      type: 'ENVIO' | 'RETIRO';
      status: 'PENDIENTE' | 'EN_RUTA' | 'ENTREGADO';
      address: string | null;
      reference: string | null;
      contact: string | null;
      contactEmail: string | null;
      estimatedDeliveryLabel: string | null;
      estimatedMinHours: number | null;
      estimatedMaxHours: number | null;
    };
    items: Array<{
      skuId: number;
      quantity: number;
      estimatedPrice: Prisma.Decimal | null;
    }>;
  }) => ({
    id: input.id,
    customerId: storefrontCustomer.id,
    customer: buildStorefrontCustomerRecord(),
    publicCode: input.publicCode,
    channel: 'WEB',
    status: 'CONFIRMADO',
    notes: input.notes,
    checkoutPlacedAt: input.checkoutPlacedAt,
    confirmedAt: input.confirmedAt,
    packedAt: null,
    shippedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
    shipping: {
      id: input.id + 400,
      orderId: input.id,
      ...input.shipping,
      createdAt: input.createdAt,
      updatedAt: input.createdAt,
    },
    items: input.items.map((item, index) => ({
      id: input.id * 10 + index + 1,
      orderId: input.id,
      skuId: item.skuId,
      quantity: item.quantity,
      estimatedPrice: item.estimatedPrice,
      createdAt: input.createdAt,
      sku: checkoutSkus.find((sku) => sku.id === item.skuId),
    })),
    sale: null,
  });

  const storefrontGoogleIdentityServiceMock = {
    verifyIdToken: jest.fn().mockResolvedValue({
      subject: 'google-sub-700',
      email: 'marcos@example.com',
      emailVerified: true,
      name: 'Marcos Moreira',
      avatarUrl: 'https://example.com/avatar.png',
    }),
  };

  const prismaMock: any = {
    $queryRaw: jest.fn().mockResolvedValue([{ ok: 1 }]),
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    category: {
      findMany: jest.fn().mockResolvedValue([storefrontCategory]),
    },
    product: {
      count: jest.fn().mockResolvedValue(1),
      findMany: jest.fn().mockResolvedValue([storefrontProduct]),
      findFirst: jest.fn().mockResolvedValue(storefrontProduct),
    },
    inventoryMovement: {
      groupBy: jest.fn(
        async (args?: { by?: string[] }) => {
          const by = args?.by ?? [];

          if (by.includes('reasonCode')) {
            return [
              { reasonCode: 'AJUSTE_MANUAL', _count: { id: 1 } },
              { reasonCode: null, _count: { id: 1 } },
            ];
          }

          if (by.length === 1 && by.includes('skuId')) {
            return [
              {
                skuId: 100,
                _max: {
                  createdAt: new Date('2026-03-05T10:00:00.000Z'),
                },
              },
              {
                skuId: 101,
                _max: {
                  createdAt: new Date('2026-02-20T10:00:00.000Z'),
                },
              },
            ];
          }

          return [
            {
              skuId: 100,
              type: MovementType.ENTRADA,
              _sum: { quantity: 4 },
            },
            {
              skuId: 101,
              type: MovementType.ENTRADA,
              _sum: { quantity: 1 },
            },
          ];
        },
      ),
    },
    sku: {
      findFirst: jest.fn(
        async (args?: { where?: { id?: number } }) => {
          const skuId = args?.where?.id;
          return checkoutSkus.find((sku) => sku.id === skuId) ?? null;
        },
      ),
      findMany: jest.fn(
        async (args?: { where?: { id?: { in?: number[] } } }) => {
          const ids = args?.where?.id?.in ?? [];
          if (ids.length === 0) {
            return checkoutSkus;
          }

          return checkoutSkus.filter((sku) => ids.includes(sku.id));
        },
      ),
    },
    orderItem: {
      groupBy: jest.fn(async (args?: { where?: { skuId?: { in?: number[] } } }) => {
        const skuIds = args?.where?.skuId?.in ?? [];
        const grouped = new Map<number, number>();

        for (const order of storefrontWebOrdersState) {
          if (!['CONFIRMADO', 'EMPACADO', 'ENVIADO'].includes(order.status)) {
            continue;
          }

          for (const item of order.items) {
            if (skuIds.length > 0 && !skuIds.includes(item.skuId)) {
              continue;
            }

            grouped.set(item.skuId, (grouped.get(item.skuId) ?? 0) + item.quantity);
          }
        }

        return Array.from(grouped.entries()).map(([skuId, quantity]) => ({
          skuId,
          _sum: {
            quantity,
          },
        }));
      }),
    },
    sale: {
      findMany: jest.fn().mockResolvedValue(dashboardSales),
    },
    order: {
      findMany: jest.fn(
        async (args?: {
          where?: { customerId?: number; channel?: string };
          orderBy?: { createdAt?: 'asc' | 'desc' };
          skip?: number;
          take?: number;
        }) => {
          if (
            args?.where?.customerId === storefrontCustomer.id &&
            args?.where?.channel === 'WEB'
          ) {
            const items = [...storefrontWebOrdersState].sort(
              (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
            );
            return items.slice(args?.skip ?? 0, (args?.skip ?? 0) + (args?.take ?? items.length));
          }

          return dashboardOrders;
        },
      ),
      create: jest.fn(async (args?: { data?: Record<string, any> }) => {
        const id = nextStorefrontWebOrderId;
        nextStorefrontWebOrderId += 1;
        const createdAt = new Date('2026-03-06T22:30:00.000Z');
        const order = buildStorefrontWebOrder({
          id,
          publicCode: `WEB-20260306-${id.toString().padStart(6, '0')}`,
          notes: (args?.data?.notes as string | null) ?? null,
          createdAt,
          checkoutPlacedAt: (args?.data?.checkoutPlacedAt as Date) ?? createdAt,
          confirmedAt: (args?.data?.confirmedAt as Date) ?? createdAt,
          shipping: {
            type: args?.data?.shipping?.create?.type ?? 'ENVIO',
            status: args?.data?.shipping?.create?.status ?? 'PENDIENTE',
            address: args?.data?.shipping?.create?.address ?? null,
            reference: args?.data?.shipping?.create?.reference ?? null,
            contact: args?.data?.shipping?.create?.contact ?? null,
            contactEmail: args?.data?.shipping?.create?.contactEmail ?? null,
            estimatedDeliveryLabel:
              args?.data?.shipping?.create?.estimatedDeliveryLabel ?? null,
            estimatedMinHours: args?.data?.shipping?.create?.estimatedMinHours ?? null,
            estimatedMaxHours: args?.data?.shipping?.create?.estimatedMaxHours ?? null,
          },
          items: (args?.data?.items?.create ?? []).map((item: any) => ({
            skuId: item.skuId,
            quantity: item.quantity,
            estimatedPrice: item.estimatedPrice ?? null,
          })),
        });
        storefrontWebOrdersState.push(order);
        return order;
      }),
      update: jest.fn(async (args?: { where?: { id?: number }; data?: Record<string, any> }) => {
        const order = storefrontWebOrdersState.find(
          (item) => item.id === args?.where?.id,
        );
        if (!order) {
          return null;
        }

        if (args?.data?.publicCode) {
          order.publicCode = args.data.publicCode;
        }

        return order;
      }),
      findUniqueOrThrow: jest.fn(async (args?: { where?: { id?: number } }) => {
        const order = storefrontWebOrdersState.find(
          (item) => item.id === args?.where?.id,
        );
        if (!order) {
          throw new Error('Order not found');
        }
        return order;
      }),
      count: jest.fn(async (args?: { where?: { customerId?: number; channel?: string } }) => {
        if (
          args?.where?.customerId === storefrontCustomer.id &&
          args?.where?.channel === 'WEB'
        ) {
          return storefrontWebOrdersState.length;
        }
        return dashboardOrders.length;
      }),
      findFirst: jest.fn(
        async (args?: { where?: { customerId?: number; channel?: string; publicCode?: string } }) =>
          storefrontWebOrdersState.find((item) => {
            if (
              args?.where?.customerId !== undefined &&
              item.customerId !== args.where.customerId
            ) {
              return false;
            }

            if (
              args?.where?.channel !== undefined &&
              item.channel !== args.where.channel
            ) {
              return false;
            }

            if (
              args?.where?.publicCode !== undefined &&
              item.publicCode !== args.where.publicCode
            ) {
              return false;
            }

            return true;
          }) ?? null,
      ),
    },
    purchase: {
      findMany: jest.fn().mockResolvedValue(dashboardPurchases),
    },
    shoppingCart: {
      findUnique: jest.fn(
        async (args?: { where?: { customerAccountId?: number } }) => {
          if (args?.where?.customerAccountId !== storefrontAccount.id) {
            return null;
          }

          return buildStorefrontCartRecord();
        },
      ),
      create: jest.fn(async () => buildStorefrontCartRecord()),
    },
    shoppingCartItem: {
      upsert: jest.fn(async (args?: { where?: { cartId_skuId?: { skuId?: number } }; create?: any; update?: any }) => {
        const skuId = args?.where?.cartId_skuId?.skuId ?? args?.create?.skuId;
        const currentIndex = storefrontCartItemsState.findIndex(
          (item) => item.skuId === skuId,
        );
        const nextQuantity = args?.update?.quantity ?? args?.create?.quantity ?? 1;
        const nextPrice =
          args?.update?.unitPriceSnapshot ??
          args?.create?.unitPriceSnapshot ??
          null;
        const normalizedPrice =
          nextPrice instanceof Prisma.Decimal
            ? nextPrice
            : nextPrice === null
              ? null
              : new Prisma.Decimal(nextPrice);

        if (currentIndex >= 0) {
          storefrontCartItemsState[currentIndex] = {
            ...storefrontCartItemsState[currentIndex],
            quantity: nextQuantity,
            unitPriceSnapshot: normalizedPrice,
            updatedAt: new Date('2026-03-06T22:15:00.000Z'),
          };
        } else {
          storefrontCartItemsState.push({
            skuId,
            quantity: nextQuantity,
            unitPriceSnapshot: normalizedPrice,
            createdAt: new Date('2026-03-06T22:15:00.000Z'),
            updatedAt: new Date('2026-03-06T22:15:00.000Z'),
          });
        }

        return buildStorefrontCartRecord();
      }),
      deleteMany: jest.fn(
        async (args?: { where?: { cartId?: number; skuId?: number } }) => {
          if (args?.where?.skuId !== undefined) {
            storefrontCartItemsState = storefrontCartItemsState.filter(
              (item) => item.skuId !== args.where?.skuId,
            );
          } else {
            storefrontCartItemsState = [];
          }

          return {
            count: 1,
          };
        },
      ),
    },
    productReturn: {
      findMany: jest.fn().mockResolvedValue([{ id: 1 }]),
    },
    user: {
      findUnique: jest.fn(
        async (args?: { where?: { id?: number; username?: string } }) => {
          const where = args?.where;

          if (where?.username === adminUser.username) {
            return adminUser;
          }

          if (where?.id === adminUser.id) {
            return adminUser;
          }

          return null;
        },
      ),
    },
    customer: {
      findFirst: jest.fn(async () => null),
      create: jest.fn(async (args?: { data?: Partial<typeof storefrontCustomer> }) => {
        storefrontCustomer = {
          ...storefrontCustomer,
          ...(args?.data ?? {}),
          id: storefrontCustomer.id,
          active: true,
        };
        storefrontAccount = {
          ...storefrontAccount,
          customer: buildStorefrontCustomerRecord(),
          customerId: storefrontCustomer.id,
        };
        return storefrontCustomer;
      }),
      update: jest.fn(async (args?: { data?: Partial<typeof storefrontCustomer> }) => {
        storefrontCustomer = {
          ...storefrontCustomer,
          ...(args?.data ?? {}),
        };
        storefrontAccount = {
          ...storefrontAccount,
          customer: buildStorefrontCustomerRecord(),
          customerId: storefrontCustomer.id,
        };
        return storefrontCustomer;
      }),
    },
    customerAddress: {
      findMany: jest.fn(
        async (args?: { where?: { customerId?: number; active?: boolean } }) =>
          storefrontAddressesState
            .filter((address) => {
              if (
                args?.where?.customerId !== undefined &&
                address.customerId !== args.where.customerId
              ) {
                return false;
              }

              if (
                args?.where?.active !== undefined &&
                address.active !== args.where.active
              ) {
                return false;
              }

              return true;
            })
            .sort((left, right) => {
              if (left.preferred !== right.preferred) {
                return Number(right.preferred) - Number(left.preferred);
              }

              return right.updatedAt.getTime() - left.updatedAt.getTime();
            }),
      ),
      findFirst: jest.fn(
        async (args?: {
          where?: { id?: number; customerId?: number; active?: boolean };
        }) =>
          storefrontAddressesState.find((address) => {
            if (args?.where?.id !== undefined && address.id !== args.where.id) {
              return false;
            }

            if (
              args?.where?.customerId !== undefined &&
              address.customerId !== args.where.customerId
            ) {
              return false;
            }

            if (
              args?.where?.active !== undefined &&
              address.active !== args.where.active
            ) {
              return false;
            }

            return true;
          }) ?? null,
      ),
      count: jest.fn(
        async (args?: { where?: { customerId?: number; active?: boolean } }) =>
          storefrontAddressesState.filter((address) => {
            if (
              args?.where?.customerId !== undefined &&
              address.customerId !== args.where.customerId
            ) {
              return false;
            }

            if (
              args?.where?.active !== undefined &&
              address.active !== args.where.active
            ) {
              return false;
            }

            return true;
          }).length,
      ),
      create: jest.fn(async (args?: { data?: Record<string, any> }) => {
        const address = {
          id: nextStorefrontAddressId,
          customerId: (args?.data?.customerId as number) ?? storefrontCustomer.id,
          label: (args?.data?.label as string | null) ?? null,
          recipientName: (args?.data?.recipientName as string | null) ?? null,
          phone: (args?.data?.phone as string | null) ?? null,
          address: (args?.data?.address as string) ?? '',
          reference: (args?.data?.reference as string | null) ?? null,
          preferred: (args?.data?.preferred as boolean) ?? false,
          active: (args?.data?.active as boolean) ?? true,
          createdAt: new Date('2026-03-06T22:20:00.000Z'),
          updatedAt: new Date('2026-03-06T22:20:00.000Z'),
        };
        nextStorefrontAddressId += 1;
        storefrontAddressesState.push(address);
        storefrontAccount = {
          ...storefrontAccount,
          customer: buildStorefrontCustomerRecord(),
        };
        return address;
      }),
      update: jest.fn(
        async (args?: { where?: { id?: number }; data?: Record<string, any> }) => {
          const address = storefrontAddressesState.find(
            (item) => item.id === args?.where?.id,
          );
          if (!address) {
            return null;
          }

          Object.assign(address, args?.data ?? {}, {
            updatedAt: new Date('2026-03-06T22:25:00.000Z'),
          });
          storefrontAccount = {
            ...storefrontAccount,
            customer: buildStorefrontCustomerRecord(),
          };
          return address;
        },
      ),
      updateMany: jest.fn(
        async (args?: {
          where?: { customerId?: number; active?: boolean; preferred?: boolean };
          data?: Record<string, any>;
        }) => {
          let count = 0;

          storefrontAddressesState = storefrontAddressesState.map((address) => {
            if (
              args?.where?.customerId !== undefined &&
              address.customerId !== args.where.customerId
            ) {
              return address;
            }

            if (
              args?.where?.active !== undefined &&
              address.active !== args.where.active
            ) {
              return address;
            }

            if (
              args?.where?.preferred !== undefined &&
              address.preferred !== args.where.preferred
            ) {
              return address;
            }

            count += 1;
            return {
              ...address,
              ...(args?.data ?? {}),
              updatedAt: new Date('2026-03-06T22:25:00.000Z'),
            };
          });

          storefrontAccount = {
            ...storefrontAccount,
            customer: buildStorefrontCustomerRecord(),
          };

          return { count };
        },
      ),
    },
    customerAccount: {
      findUnique: jest.fn(async () => null),
      findFirst: jest.fn(async () => ({
        ...storefrontAccount,
        customer: buildStorefrontCustomerRecord(),
      })),
      create: jest.fn(async (args?: { data?: Record<string, unknown> }) => {
        storefrontAccount = {
          ...storefrontAccount,
          ...(args?.data ?? {}),
          customer: buildStorefrontCustomerRecord(),
          id: storefrontAccount.id,
          customerId: storefrontCustomer.id,
        };
        return storefrontAccount;
      }),
      update: jest.fn(async (args?: { data?: Record<string, unknown> }) => {
        storefrontAccount = {
          ...storefrontAccount,
          ...(args?.data ?? {}),
          customer: buildStorefrontCustomerRecord(),
        };
        return storefrontAccount;
      }),
    },
  };
  prismaMock.$transaction = jest.fn(async (callback: (tx: any) => unknown) =>
    callback(prismaMock),
  );

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.PORT = '3100';
    process.env.API_PREFIX = '/api/v1';
    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.AUTH_LOGIN_RATE_LIMIT_ENABLED = 'true';
    process.env.AUTH_LOGIN_MAX_ATTEMPTS = '3';
    process.env.AUTH_LOGIN_WINDOW_MS = '60000';
    process.env.AUTH_LOGIN_BLOCK_MS = '60000';
    process.env.STOREFRONT_CUSTOMER_JWT_SECRET = 'test-storefront-customer-secret';
    process.env.STOREFRONT_CUSTOMER_JWT_EXPIRES_IN = '30d';
    process.env.STOREFRONT_GOOGLE_CLIENT_ID =
      'test-google-client-id.apps.googleusercontent.com';
    process.env.DATABASE_URL =
      'postgresql://arduino_user:arduino_pass@localhost:5433/arduino_store_test?schema=public';

    const { AppModule } = await import('../src/app.module');

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .overrideProvider(StorefrontGoogleIdentityService)
      .useValue(storefrontGoogleIdentityServiceMock)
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

  beforeEach(() => {
    jest.clearAllMocks();
    storefrontCustomer = {
      id: 600,
      fullName: 'Marcos Moreira',
      email: 'marcos@example.com',
      phone: null,
      address: null,
      active: true,
    };
    storefrontAddressesState = [];
    nextStorefrontAddressId = 1600;
    storefrontAccount = {
      id: 700,
      customerId: storefrontCustomer.id,
      provider: 'GOOGLE',
      providerSubject: 'google-sub-700',
      email: 'marcos@example.com',
      emailVerified: true,
      avatarUrl: 'https://example.com/avatar.png',
      active: true,
      lastLoginAt: new Date('2026-03-06T22:00:00.000Z'),
      customer: buildStorefrontCustomerRecord(),
    };
    storefrontCartItemsState = [];
    storefrontWebOrdersState = [];
    nextStorefrontWebOrderId = 1200;
    prismaMock.$queryRaw.mockResolvedValue([{ ok: 1 }]);
    prismaMock.category.findMany.mockResolvedValue([storefrontCategory]);
    prismaMock.product.count.mockResolvedValue(1);
    prismaMock.product.findMany.mockResolvedValue([storefrontProduct]);
    prismaMock.product.findFirst.mockImplementation(
      async (args?: { where?: { id?: number } }) =>
        args?.where?.id === undefined || args.where.id === storefrontProduct.id
          ? storefrontProduct
          : null,
    );
    prismaMock.inventoryMovement.groupBy.mockResolvedValue([
      {
        skuId: 100,
        type: MovementType.ENTRADA,
        _sum: { quantity: 4 },
      },
      {
        skuId: 101,
        type: MovementType.ENTRADA,
        _sum: { quantity: 1 },
      },
    ]);
    prismaMock.inventoryMovement.groupBy.mockImplementation(
      async (args?: { by?: string[] }) => {
        const by = args?.by ?? [];

        if (by.includes('reasonCode')) {
          return [
            { reasonCode: 'AJUSTE_MANUAL', _count: { id: 1 } },
            { reasonCode: null, _count: { id: 1 } },
          ];
        }

        if (by.length === 1 && by.includes('skuId')) {
          return [
            {
              skuId: 100,
              _max: {
                createdAt: new Date('2026-03-05T10:00:00.000Z'),
              },
            },
            {
              skuId: 101,
              _max: {
                createdAt: new Date('2026-02-20T10:00:00.000Z'),
              },
            },
          ];
        }

        return [
          {
            skuId: 100,
            type: MovementType.ENTRADA,
            _sum: { quantity: 4 },
          },
          {
            skuId: 101,
            type: MovementType.ENTRADA,
            _sum: { quantity: 1 },
          },
        ];
      },
    );
    prismaMock.sku.findMany.mockImplementation(
      async (args?: { where?: { id?: { in?: number[] } } }) => {
        const ids = args?.where?.id?.in ?? [];
        if (ids.length === 0) {
          return checkoutSkus;
        }

        return checkoutSkus.filter((sku) => ids.includes(sku.id));
      },
    );
    prismaMock.sku.findFirst.mockImplementation(
      async (args?: { where?: { id?: number } }) =>
        checkoutSkus.find((sku) => sku.id === args?.where?.id) ?? null,
    );
    prismaMock.sale.findMany.mockResolvedValue(dashboardSales);
    prismaMock.order.findMany.mockImplementation(
      async (args?: {
        where?: { customerId?: number; channel?: string };
        skip?: number;
        take?: number;
      }) => {
        if (
          args?.where?.customerId === storefrontCustomer.id &&
          args?.where?.channel === 'WEB'
        ) {
          const items = [...storefrontWebOrdersState].sort(
            (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
          );
          return items.slice(
            args?.skip ?? 0,
            (args?.skip ?? 0) + (args?.take ?? items.length),
          );
        }

        return dashboardOrders;
      },
    );
    prismaMock.order.create.mockImplementation(async (args?: { data?: Record<string, any> }) => {
      const id = nextStorefrontWebOrderId;
      nextStorefrontWebOrderId += 1;
      const createdAt = new Date('2026-03-06T22:30:00.000Z');
      const order = buildStorefrontWebOrder({
        id,
        publicCode: `WEB-20260306-${id.toString().padStart(6, '0')}`,
        notes: (args?.data?.notes as string | null) ?? null,
        createdAt,
        checkoutPlacedAt: (args?.data?.checkoutPlacedAt as Date) ?? createdAt,
        confirmedAt: (args?.data?.confirmedAt as Date) ?? createdAt,
        shipping: {
          type: args?.data?.shipping?.create?.type ?? 'ENVIO',
          status: args?.data?.shipping?.create?.status ?? 'PENDIENTE',
          address: args?.data?.shipping?.create?.address ?? null,
          reference: args?.data?.shipping?.create?.reference ?? null,
          contact: args?.data?.shipping?.create?.contact ?? null,
          contactEmail: args?.data?.shipping?.create?.contactEmail ?? null,
          estimatedDeliveryLabel:
            args?.data?.shipping?.create?.estimatedDeliveryLabel ?? null,
          estimatedMinHours: args?.data?.shipping?.create?.estimatedMinHours ?? null,
          estimatedMaxHours: args?.data?.shipping?.create?.estimatedMaxHours ?? null,
        },
        items: (args?.data?.items?.create ?? []).map((item: any) => ({
          skuId: item.skuId,
          quantity: item.quantity,
          estimatedPrice: item.estimatedPrice ?? null,
        })),
      });
      storefrontWebOrdersState.push(order);
      return order;
    });
    prismaMock.order.update.mockImplementation(
      async (args?: { where?: { id?: number }; data?: Record<string, any> }) => {
        const order = storefrontWebOrdersState.find(
          (item) => item.id === args?.where?.id,
        );
        if (!order) {
          return null;
        }

        if (args?.data?.publicCode) {
          order.publicCode = args.data.publicCode;
        }

        return order;
      },
    );
    prismaMock.order.findUniqueOrThrow.mockImplementation(
      async (args?: { where?: { id?: number } }) => {
        const order = storefrontWebOrdersState.find(
          (item) => item.id === args?.where?.id,
        );
        if (!order) {
          throw new Error('Order not found');
        }
        return order;
      },
    );
    prismaMock.order.count.mockImplementation(
      async (args?: { where?: { customerId?: number; channel?: string } }) => {
        if (
          args?.where?.customerId === storefrontCustomer.id &&
          args?.where?.channel === 'WEB'
        ) {
          return storefrontWebOrdersState.length;
        }
        return dashboardOrders.length;
      },
    );
    prismaMock.order.findFirst.mockImplementation(
      async (args?: {
        where?: { customerId?: number; channel?: string; publicCode?: string };
      }) =>
        storefrontWebOrdersState.find(
          (item) =>
            item.customerId === args?.where?.customerId &&
            item.channel === args?.where?.channel &&
            item.publicCode === args?.where?.publicCode,
        ) ?? null,
    );
    prismaMock.purchase.findMany.mockResolvedValue(dashboardPurchases);
    prismaMock.productReturn.findMany.mockResolvedValue([{ id: 1 }]);
    prismaMock.shoppingCart.findUnique.mockImplementation(
      async (args?: { where?: { customerAccountId?: number } }) => {
        if (args?.where?.customerAccountId !== storefrontAccount.id) {
          return null;
        }

        return buildStorefrontCartRecord();
      },
    );
    prismaMock.shoppingCart.create.mockImplementation(async () =>
      buildStorefrontCartRecord(),
    );
    prismaMock.shoppingCartItem.upsert.mockImplementation(
      async (args?: {
        where?: { cartId_skuId?: { skuId?: number } };
        create?: any;
        update?: any;
      }) => {
        const skuId = args?.where?.cartId_skuId?.skuId ?? args?.create?.skuId;
        const currentIndex = storefrontCartItemsState.findIndex(
          (item) => item.skuId === skuId,
        );
        const nextQuantity =
          args?.update?.quantity ?? args?.create?.quantity ?? 1;
        const nextPrice =
          args?.update?.unitPriceSnapshot ??
          args?.create?.unitPriceSnapshot ??
          null;
        const normalizedPrice =
          nextPrice instanceof Prisma.Decimal
            ? nextPrice
            : nextPrice === null
              ? null
              : new Prisma.Decimal(nextPrice);

        if (currentIndex >= 0) {
          storefrontCartItemsState[currentIndex] = {
            ...storefrontCartItemsState[currentIndex],
            quantity: nextQuantity,
            unitPriceSnapshot: normalizedPrice,
            updatedAt: new Date('2026-03-06T22:15:00.000Z'),
          };
        } else {
          storefrontCartItemsState.push({
            skuId,
            quantity: nextQuantity,
            unitPriceSnapshot: normalizedPrice,
            createdAt: new Date('2026-03-06T22:15:00.000Z'),
            updatedAt: new Date('2026-03-06T22:15:00.000Z'),
          });
        }

        return buildStorefrontCartRecord();
      },
    );
    prismaMock.shoppingCartItem.deleteMany.mockImplementation(
      async (args?: { where?: { cartId?: number; skuId?: number } }) => {
        if (args?.where?.skuId !== undefined) {
          storefrontCartItemsState = storefrontCartItemsState.filter(
            (item) => item.skuId !== args.where?.skuId,
          );
        } else {
          storefrontCartItemsState = [];
        }

        return { count: 1 };
      },
    );
    prismaMock.orderItem.groupBy.mockImplementation(
      async (args?: { where?: { skuId?: { in?: number[] } } }) => {
        const skuIds = args?.where?.skuId?.in ?? [];
        const grouped = new Map<number, number>();

        for (const order of storefrontWebOrdersState) {
          if (!['CONFIRMADO', 'EMPACADO', 'ENVIADO'].includes(order.status)) {
            continue;
          }

          for (const item of order.items) {
            if (skuIds.length > 0 && !skuIds.includes(item.skuId)) {
              continue;
            }
            grouped.set(item.skuId, (grouped.get(item.skuId) ?? 0) + item.quantity);
          }
        }

        return Array.from(grouped.entries()).map(([skuId, quantity]) => ({
          skuId,
          _sum: { quantity },
        }));
      },
    );
    prismaMock.user.findUnique.mockImplementation(
      async (args?: { where?: { id?: number; username?: string } }) => {
        const where = args?.where;

        if (where?.username === adminUser.username) {
          return adminUser;
        }

        if (where?.id === adminUser.id) {
          return adminUser;
        }

        return null;
      },
    );
    prismaMock.customer.findFirst.mockResolvedValue(null);
    prismaMock.customer.create.mockImplementation(
      async (args?: { data?: Partial<typeof storefrontCustomer> }) => {
        storefrontCustomer = {
          ...storefrontCustomer,
          ...(args?.data ?? {}),
          id: storefrontCustomer.id,
          active: true,
        };
        storefrontAccount = {
          ...storefrontAccount,
          customer: buildStorefrontCustomerRecord(),
          customerId: storefrontCustomer.id,
        };
        return storefrontCustomer;
      },
    );
    prismaMock.customer.update.mockImplementation(
      async (args?: { data?: Partial<typeof storefrontCustomer> }) => {
        storefrontCustomer = {
          ...storefrontCustomer,
          ...(args?.data ?? {}),
        };
        storefrontAccount = {
          ...storefrontAccount,
          customer: buildStorefrontCustomerRecord(),
          customerId: storefrontCustomer.id,
        };
        return storefrontCustomer;
      },
    );
    prismaMock.customerAccount.findUnique.mockImplementation(async () => storefrontAccount);
    prismaMock.customerAccount.findFirst.mockImplementation(async () => storefrontAccount);
    prismaMock.customerAccount.create.mockImplementation(
      async (args?: { data?: Record<string, unknown> }) => {
        storefrontAccount = {
          ...storefrontAccount,
          ...(args?.data ?? {}),
          customer: buildStorefrontCustomerRecord(),
          id: storefrontAccount.id,
          customerId: storefrontCustomer.id,
        };
        return storefrontAccount;
      },
    );
    prismaMock.customerAccount.update.mockImplementation(
      async (args?: { data?: Record<string, unknown> }) => {
        storefrontAccount = {
          ...storefrontAccount,
          ...(args?.data ?? {}),
          customer: buildStorefrontCustomerRecord(),
        };
        return storefrontAccount;
      },
    );
    storefrontGoogleIdentityServiceMock.verifyIdToken.mockResolvedValue({
      subject: 'google-sub-700',
      email: 'marcos@example.com',
      emailVerified: true,
      name: 'Marcos Moreira',
      avatarUrl: 'https://example.com/avatar.png',
    });
  });

  it('GET /health returns wrapped success and generated request id', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(response.headers['x-request-id']).toMatch(/^[a-z0-9]{8}$/i);
    expect(response.body).toMatchObject({
      ok: true,
      data: {
        status: 'ok',
        db: { ok: true },
      },
      meta: {
        path: '/api/v1/health',
        requestId: response.headers['x-request-id'],
      },
    });
    expect(response.body.meta.timestamp).toEqual(expect.any(String));
  });

  it('POST /auth/login returns wrapped auth payload and preserves X-Request-Id', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('X-Request-Id', 'manualreq01')
      .send({
        username: 'admin',
        password: '123456',
      })
      .expect(200);

    expect(response.headers['x-request-id']).toBe('manualreq01');
    expect(response.body.ok).toBe(true);
    expect(response.body.meta.requestId).toBe('manualreq01');
    expect(response.body.data.user).toMatchObject({
      id: 1,
      username: 'admin',
      role: 'ADMIN',
      active: true,
    });
    expect(response.body.data.accessToken).toEqual(expect.any(String));
  });

  it('POST /auth/login returns validation contract on invalid request body', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        username: '',
        password: '',
      })
      .expect(400);

    expect(response.body).toMatchObject({
      ok: false,
      errorCode: ERROR_CODES.VALIDATION_ERROR,
      message: 'La solicitud contiene errores de validacion.',
      path: '/api/v1/auth/login',
      requestId: response.headers['x-request-id'],
    });
    expect(response.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'username' }),
        expect.objectContaining({ field: 'password' }),
      ]),
    );
  });

  it('POST /auth/login rate limits repeated invalid credentials', async () => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .set('X-Forwarded-For', '203.0.113.10')
        .send({
          username: 'admin',
          password: 'bad-password',
        })
        .expect(401);
    }

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', '203.0.113.10')
      .send({
        username: 'admin',
        password: 'bad-password',
      })
      .expect(429);

    expect(response.body).toMatchObject({
      ok: false,
      errorCode: ERROR_CODES.TOO_MANY_REQUESTS,
      path: '/api/v1/auth/login',
      requestId: response.headers['x-request-id'],
    });
  });

  it('GET /auth/me returns auth contract when token is missing', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .expect(401);

    expect(response.body).toMatchObject({
      ok: false,
      errorCode: ERROR_CODES.UNAUTHORIZED,
      path: '/api/v1/auth/me',
      requestId: response.headers['x-request-id'],
    });
  });

  it('GET /auth/me returns wrapped user payload when token is valid', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        username: 'admin',
        password: '123456',
      })
      .expect(200);

    const accessToken = loginResponse.body.data.accessToken as string;

    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      ok: true,
      data: {
        id: 1,
        username: 'admin',
        roleId: 1,
      },
      meta: {
        path: '/api/v1/auth/me',
        requestId: response.headers['x-request-id'],
      },
    });
  });

  it('GET /storefront/categories exposes only public catalog categories', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/storefront/categories')
      .expect(200);

    expect(response.body).toMatchObject({
      ok: true,
      data: [
        {
          id: 10,
          name: 'Sensores',
          productCount: 1,
        },
      ],
      meta: {
        path: '/api/v1/storefront/categories',
        requestId: response.headers['x-request-id'],
      },
    });
  });

  it('GET /storefront/products returns public summaries without exposing exact stock', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/storefront/products')
      .query({ categoryId: 10 })
      .expect(200);

    expect(response.body).toMatchObject({
      ok: true,
      data: {
        items: [
          {
            id: 50,
            name: 'Sensor ultrasónico HC-SR04',
            category: {
              id: 10,
              name: 'Sensores',
            },
            skuCount: 2,
            minReferencePrice: '2.8',
            maxReferencePrice: '3.5',
            hasStock: true,
            availabilityStatus: 'IN_STOCK',
          },
        ],
        total: 1,
      },
    });
    expect(response.body.data.items[0].stock).toBeUndefined();
  });

  it('GET /storefront/products/:id returns purchasable variants for ecommerce', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/storefront/products/50')
      .expect(200);

    expect(response.body).toMatchObject({
      ok: true,
      data: {
        id: 50,
        skuCount: 2,
        hasStock: true,
        availabilityStatus: 'IN_STOCK',
        skus: [
          expect.objectContaining({
            id: 100,
            skuCode: 'HC-SR04-ORIG',
            canPurchase: true,
            availabilityStatus: 'IN_STOCK',
          }),
          expect.objectContaining({
            id: 101,
            skuCode: 'HC-SR04-COMP',
            canPurchase: true,
            availabilityStatus: 'LOW_STOCK',
          }),
        ],
      },
    });
    expect(response.body.data.skus[0].stock).toBeUndefined();
  });

  it('POST /storefront/checkout/simulate generates a downloadable non-fiscal order', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/storefront/checkout/simulate')
      .send({
        customerName: 'Marcos Moreira',
        customerEmail: 'marcos@example.com',
        contactPhone: '0999999999',
        shippingType: 'ENVIO',
        address: 'Guayaquil, Alborada etapa 3',
        reference: 'Casa esquinera',
        items: [
          { skuId: 100, quantity: 2 },
          { skuId: 101, quantity: 1 },
        ],
      })
      .expect(201);

    expect(response.body).toMatchObject({
      ok: true,
      data: {
        documentType: 'ORDEN_SIMULADA',
        legalDisclaimer:
          'Documento simulado para cotizacion. No constituye factura fiscal ni pago confirmado.',
        customer: {
          name: 'Marcos Moreira',
        },
        shipping: {
          type: 'ENVIO',
          estimatedDelivery: {
            label: 'Entrega hipotetica dentro de 6 a 24 horas en Guayaquil.',
            minHours: 6,
            maxHours: 24,
          },
        },
        totals: {
          subtotal: '9.80',
          shippingCost: '0.00',
          total: '9.80',
        },
      },
    });
    expect(response.body.data.simulationId).toMatch(/^SIM-\d{8}-[A-Z0-9]{6}$/);
    expect(response.body.data.downloadUrl).toContain(
      `/api/v1/storefront/checkout/simulations/${response.body.data.simulationId}/download`,
    );
    expect(response.body.data.pdfDownloadUrl).toContain(
      `/api/v1/storefront/checkout/simulations/${response.body.data.simulationId}/download.pdf`,
    );
  });

  it('POST /storefront/auth/google returns storefront customer session', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/storefront/auth/google')
      .send({
        idToken: 'google-id-token-demo',
      })
      .expect(201);

    expect(storefrontGoogleIdentityServiceMock.verifyIdToken).toHaveBeenCalledWith(
      'google-id-token-demo',
    );
    expect(response.body).toMatchObject({
      ok: true,
      data: {
        account: {
          provider: 'GOOGLE',
          email: 'marcos@example.com',
        },
        customer: {
          fullName: 'Marcos Moreira',
          email: 'marcos@example.com',
        },
      },
    });
    expect(response.body.data.accessToken).toEqual(expect.any(String));
  });

  it('GET /storefront/auth/me returns storefront customer session with valid token', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/auth/google')
      .send({
        idToken: 'google-id-token-demo',
      })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;
    const response = await request(app.getHttpServer())
      .get('/api/v1/storefront/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      ok: true,
      data: {
        account: {
          id: 700,
          provider: 'GOOGLE',
        },
        customer: {
          id: 600,
          fullName: 'Marcos Moreira',
        },
        checkoutDefaults: {
          contactEmail: 'marcos@example.com',
        },
      },
    });
  });

  it('PATCH /storefront/auth/me updates customer profile and checkout defaults', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/auth/google')
      .send({
        idToken: 'google-id-token-demo',
      })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;

    const updateResponse = await request(app.getHttpServer())
      .patch('/api/v1/storefront/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        fullName: 'Marcos Moreira Dev',
        phone: '0999999999',
        address: 'Guayaquil, Alborada etapa 3',
      })
      .expect(200);

    expect(updateResponse.body).toMatchObject({
      ok: true,
      data: {
        customer: {
          fullName: 'Marcos Moreira Dev',
          phone: '0999999999',
          address: 'Guayaquil, Alborada etapa 3',
        },
        checkoutDefaults: {
          contactPhone: '0999999999',
          contactEmail: 'marcos@example.com',
          shippingAddress: 'Guayaquil, Alborada etapa 3',
        },
      },
    });
  });

  it('storefront addresses CRUD keeps preferred address consistent for the ecommerce client', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/auth/google')
      .send({
        idToken: 'google-id-token-demo',
      })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;

    const homeResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/addresses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        label: 'Casa',
        phone: '0999999999',
        address: 'Guayaquil, Alborada etapa 3',
        reference: 'Casa esquinera',
        preferred: true,
      })
      .expect(201);

    const officeResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/addresses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        label: 'Trabajo',
        phone: '0988888888',
        address: 'Guayaquil, Kennedy Norte',
        reference: 'Edificio azul',
      })
      .expect(201);

    const homeId = homeResponse.body.data.id as number;
    const officeId = officeResponse.body.data.id as number;

    const listBeforePreferredChange = await request(app.getHttpServer())
      .get('/api/v1/storefront/addresses')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(listBeforePreferredChange.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: homeId,
          label: 'Casa',
          preferred: true,
        }),
        expect.objectContaining({
          id: officeId,
          label: 'Trabajo',
          preferred: false,
        }),
      ]),
    );

    await request(app.getHttpServer())
      .patch(`/api/v1/storefront/addresses/${officeId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        reference: 'Edificio azul, piso 2',
      })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/storefront/addresses/${officeId}/preferred`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const meResponse = await request(app.getHttpServer())
      .get('/api/v1/storefront/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(meResponse.body.data.checkoutDefaults).toMatchObject({
      contactPhone: '0988888888',
      contactEmail: 'marcos@example.com',
      shippingAddress: 'Guayaquil, Kennedy Norte',
      shippingReference: 'Edificio azul, piso 2',
      preferredAddressId: officeId,
    });

    const deleteResponse = await request(app.getHttpServer())
      .delete(`/api/v1/storefront/addresses/${homeId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(deleteResponse.body.data).toMatchObject({
      id: homeId,
      active: false,
    });

    const finalListResponse = await request(app.getHttpServer())
      .get('/api/v1/storefront/addresses')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(finalListResponse.body.data).toEqual([
      expect.objectContaining({
        id: officeId,
        preferred: true,
      }),
    ]);
  });

  it('GET /storefront/cart returns empty persisted cart for authenticated customer', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/auth/google')
      .send({
        idToken: 'google-id-token-demo',
      })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;
    const response = await request(app.getHttpServer())
      .get('/api/v1/storefront/cart')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      ok: true,
      data: {
        cartId: 950,
        items: [],
        totals: {
          totalItems: 0,
          subtotal: '0.00',
        },
      },
    });
  });

  it('PUT /storefront/cart/items persists item and GET /storefront/cart reflects it', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/auth/google')
      .send({
        idToken: 'google-id-token-demo',
      })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;

    const updateResponse = await request(app.getHttpServer())
      .put('/api/v1/storefront/cart/items')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        skuId: 100,
        quantity: 2,
      })
      .expect(200);

    expect(updateResponse.body).toMatchObject({
      ok: true,
      data: {
        cartId: 950,
        totals: {
          totalItems: 2,
          subtotal: '7.00',
        },
      },
    });
    expect(updateResponse.body.data.items[0]).toMatchObject({
      skuId: 100,
      skuCode: 'HC-SR04-ORIG',
      quantity: 2,
      canCheckout: true,
    });

    const cartResponse = await request(app.getHttpServer())
      .get('/api/v1/storefront/cart')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(cartResponse.body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          skuId: 100,
          quantity: 2,
          subtotal: '7.00',
        }),
      ]),
    );
  });

  it('POST /storefront/orders/checkout creates persisted WEB order and clears cart', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/auth/google')
      .send({
        idToken: 'google-id-token-demo',
      })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;

    await request(app.getHttpServer())
      .put('/api/v1/storefront/cart/items')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        skuId: 100,
        quantity: 2,
      })
      .expect(200);

    const checkoutResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/orders/checkout')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        contactPhone: '0999999999',
        shippingType: 'ENVIO',
        address: 'Guayaquil, Alborada etapa 3',
        reference: 'Casa esquinera',
        notes: 'Entregar en horario de oficina',
      })
      .expect(201);

    const publicCode = checkoutResponse.body.data.publicCode as string;

    expect(checkoutResponse.body).toMatchObject({
      ok: true,
      data: {
        channel: 'WEB',
        status: 'CONFIRMADO',
        customer: {
          fullName: 'Marcos Moreira',
        },
        shipping: {
          type: 'ENVIO',
          contact: '0999999999',
          estimatedDelivery: {
            label: 'Entrega hipotetica dentro de 6 a 24 horas en Guayaquil.',
            minHours: 6,
            maxHours: 24,
          },
        },
        totals: {
          total: '7.00',
        },
      },
    });
    expect(publicCode).toMatch(/^WEB-\d{8}-\d{6}$/);

    const listResponse = await request(app.getHttpServer())
      .get('/api/v1/storefront/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(listResponse.body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          publicCode,
          channel: 'WEB',
        }),
      ]),
    );

    const detailResponse = await request(app.getHttpServer())
      .get(`/api/v1/storefront/orders/${publicCode}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(detailResponse.body.data).toMatchObject({
      publicCode,
      channel: 'WEB',
      shipping: {
        address: 'Guayaquil, Alborada etapa 3',
      },
    });

    const cartResponse = await request(app.getHttpServer())
      .get('/api/v1/storefront/cart')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(cartResponse.body.data).toMatchObject({
      items: [],
      totals: {
        totalItems: 0,
        subtotal: '0.00',
      },
    });
  });

  it('POST /storefront/orders/checkout can use saved profile defaults and GET /tracking returns timeline', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/auth/google')
      .send({
        idToken: 'google-id-token-demo',
      })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;

    await request(app.getHttpServer())
      .patch('/api/v1/storefront/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        phone: '0999999999',
        address: 'Guayaquil, Alborada etapa 3',
      })
      .expect(200);

    await request(app.getHttpServer())
      .put('/api/v1/storefront/cart/items')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        skuId: 100,
        quantity: 1,
      })
      .expect(200);

    const checkoutResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/orders/checkout')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        shippingType: 'ENVIO',
      })
      .expect(201);

    const publicCode = checkoutResponse.body.data.publicCode as string;

    expect(checkoutResponse.body.data.shipping).toMatchObject({
      contact: '0999999999',
      address: 'Guayaquil, Alborada etapa 3',
    });

    const trackingResponse = await request(app.getHttpServer())
      .get(`/api/v1/storefront/orders/${publicCode}/tracking`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(trackingResponse.body).toMatchObject({
      ok: true,
      data: {
        publicCode,
        status: 'CONFIRMADO',
        shipping: {
          status: 'PENDIENTE',
        },
      },
    });
    expect(trackingResponse.body.data.timeline).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: 'checkout_placed',
          completed: true,
        }),
        expect.objectContaining({
          key: 'confirmed',
          completed: true,
        }),
      ]),
    );
  });

  it('POST /storefront/orders/checkout can reuse a saved storefront address by id', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/auth/google')
      .send({
        idToken: 'google-id-token-demo',
      })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;

    const addressResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/addresses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        label: 'Casa',
        phone: '0999999999',
        address: 'Guayaquil, Alborada etapa 3',
        reference: 'Casa esquinera',
        preferred: true,
      })
      .expect(201);

    await request(app.getHttpServer())
      .put('/api/v1/storefront/cart/items')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        skuId: 100,
        quantity: 1,
      })
      .expect(200);

    const checkoutResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/orders/checkout')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        shippingType: 'ENVIO',
        addressId: addressResponse.body.data.id,
      })
      .expect(201);

    expect(checkoutResponse.body.data.shipping).toMatchObject({
      contact: '0999999999',
      address: 'Guayaquil, Alborada etapa 3',
      reference: 'Casa esquinera',
    });
  });

  it('GET /storefront/orders/:publicCode/download.pdf returns PDF attachment for persisted web order', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/auth/google')
      .send({
        idToken: 'google-id-token-demo',
      })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;

    await request(app.getHttpServer())
      .put('/api/v1/storefront/cart/items')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        skuId: 100,
        quantity: 1,
      })
      .expect(200);

    const checkoutResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/orders/checkout')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        contactPhone: '0999999999',
        shippingType: 'RETIRO',
      })
      .expect(201);

    const publicCode = checkoutResponse.body.data.publicCode as string;
    const response = await request(app.getHttpServer())
      .get(`/api/v1/storefront/orders/${publicCode}/download.pdf`)
      .set('Authorization', `Bearer ${accessToken}`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);

    expect(response.headers['content-type']).toContain('application/pdf');
    expect(response.headers['content-disposition']).toContain(
      `orden-web-${publicCode}.pdf`,
    );
    expect((response.body as Buffer).subarray(0, 4).toString()).toBe('%PDF');
  });

  it('GET /storefront/checkout/simulations/:id/download returns html attachment', async () => {
    const simulationResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/checkout/simulate')
      .send({
        customerName: 'Marcos Moreira',
        contactPhone: '0999999999',
        shippingType: 'RETIRO',
        items: [{ skuId: 100, quantity: 1 }],
      })
      .expect(201);

    const simulationId = simulationResponse.body.data.simulationId as string;
    const response = await request(app.getHttpServer())
      .get(`/api/v1/storefront/checkout/simulations/${simulationId}/download`)
      .expect(200);

    expect(response.headers['content-disposition']).toContain(
      `orden-simulada-${simulationId}.html`,
    );
    expect(response.text).toContain(`Orden simulada ${simulationId}`);
    expect(response.text).toContain('Documento simulado para cotizacion.');
  });

  it('GET /storefront/checkout/simulations/:id/download.pdf returns pdf attachment', async () => {
    const simulationResponse = await request(app.getHttpServer())
      .post('/api/v1/storefront/checkout/simulate')
      .send({
        customerName: 'Marcos Moreira',
        contactPhone: '0999999999',
        shippingType: 'ENVIO',
        address: 'Guayaquil, Sauces 4',
        items: [{ skuId: 100, quantity: 1 }],
      })
      .expect(201);

    const simulationId = simulationResponse.body.data.simulationId as string;
    const response = await request(app.getHttpServer())
      .get(`/api/v1/storefront/checkout/simulations/${simulationId}/download.pdf`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);

    expect(response.headers['content-type']).toContain('application/pdf');
    expect(response.headers['content-disposition']).toContain(
      `orden-simulada-${simulationId}.pdf`,
    );
    expect((response.body as Buffer).subarray(0, 4).toString()).toBe('%PDF');
  });

  it('GET /dashboard/summary returns wrapped admin kpis and descriptive stats', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        username: 'admin',
        password: '123456',
      })
      .expect(200);

    const accessToken = loginResponse.body.data.accessToken as string;
    const response = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${accessToken}`)
      .query({
        from: '2026-03-01',
        to: '2026-03-05',
      })
      .expect(200);

    expect(response.body).toMatchObject({
      ok: true,
      data: {
        range: {
          from: '2026-03-01',
          to: '2026-03-05',
        },
        kpis: {
          totalRevenue: 11,
          totalCollected: 9,
          pendingBalance: 2,
          closedSales: 2,
          averageTicket: 5.5,
          medianTicket: 5.5,
          pendingOrders: 1,
          pendingPurchases: 1,
          lowStockSkus: 1,
          returnDocuments: 1,
          returnRatePct: 50,
        },
        modes: {
          paymentMethod: {
            value: 'EFECTIVO',
            frequency: 1,
          },
        },
      },
      meta: {
        path: '/api/v1/dashboard/summary?from=2026-03-01&to=2026-03-05',
        requestId: response.headers['x-request-id'],
      },
    });
  });
});
