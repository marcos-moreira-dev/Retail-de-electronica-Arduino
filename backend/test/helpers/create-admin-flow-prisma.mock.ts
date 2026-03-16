import {
  Prisma,
  RoleName,
  ShippingStatus,
} from '@prisma/client';

function matchesDateRange(date: Date, range?: { gte?: Date; lte?: Date; lt?: Date }) {
  if (!range) return true;
  if (range.gte && date < range.gte) return false;
  if (range.lte && date > range.lte) return false;
  if (range.lt && date >= range.lt) return false;
  return true;
}

function sortByOrderBy(items: any[], orderBy: any, fallbackField = 'createdAt') {
  const normalizedOrderBy = orderBy ?? { [fallbackField]: 'desc' };
  const [field, direction] = Object.entries(normalizedOrderBy)[0] as [
    string,
    'asc' | 'desc',
  ];

  return items.sort((left, right) => {
    const leftValue = left[field];
    const rightValue = right[field];

    if (leftValue === rightValue) return 0;
    if (leftValue === null || leftValue === undefined) return 1;
    if (rightValue === null || rightValue === undefined) return -1;

    const leftComparable =
      leftValue instanceof Date
        ? leftValue.getTime()
        : leftValue instanceof Prisma.Decimal
          ? leftValue.toNumber()
          : leftValue;
    const rightComparable =
      rightValue instanceof Date
        ? rightValue.getTime()
        : rightValue instanceof Prisma.Decimal
          ? rightValue.toNumber()
          : rightValue;

    if (leftComparable < rightComparable) {
      return direction === 'asc' ? -1 : 1;
    }

    return direction === 'asc' ? 1 : -1;
  });
}

export function createAdminFlowPrismaMock(passwordHash: string) {
  const now = () => new Date();
  const decimal = (value: number) => new Prisma.Decimal(value);
  const ids = {
    purchase: 1,
    purchaseItem: 1,
    movement: 1,
    order: 1,
    orderItem: 1,
    shipping: 1,
    sale: 1,
    saleItem: 1,
    payment: 1,
    productReturn: 1,
    returnItem: 1,
    audit: 1,
  };
  const next = (key: keyof typeof ids) => ids[key]++;

  const state = {
    roles: [
      {
        id: 1,
        name: RoleName.ADMIN,
        createdAt: now(),
        updatedAt: now(),
      },
      {
        id: 2,
        name: RoleName.VENDEDOR,
        createdAt: now(),
        updatedAt: now(),
      },
      {
        id: 3,
        name: RoleName.BODEGA,
        createdAt: now(),
        updatedAt: now(),
      },
    ],
    users: [
      {
        id: 1,
        roleId: 1,
        name: 'Admin Principal',
        username: 'admin',
        passwordHash,
        active: true,
        createdAt: now(),
        updatedAt: now(),
      },
      {
        id: 2,
        roleId: 2,
        name: 'Vendedor Principal',
        username: 'vendedor',
        passwordHash,
        active: true,
        createdAt: now(),
        updatedAt: now(),
      },
      {
        id: 3,
        roleId: 3,
        name: 'Bodega Principal',
        username: 'bodega',
        passwordHash,
        active: true,
        createdAt: now(),
        updatedAt: now(),
      },
    ],
    categories: [
      {
        id: 1,
        name: 'Placas',
        description: 'Placas Arduino',
        active: true,
        published: true,
        createdAt: now(),
        updatedAt: now(),
      },
      {
        id: 2,
        name: 'Sensores',
        description: 'Sensores para proyectos',
        active: true,
        published: true,
        createdAt: now(),
        updatedAt: now(),
      },
    ],
    products: [
      {
        id: 1,
        categoryId: 1,
        name: 'Arduino Uno R3',
        description: 'Placa Arduino',
        active: true,
        published: true,
        createdAt: now(),
        updatedAt: now(),
      },
      {
        id: 2,
        categoryId: 2,
        name: 'Sensor HC-SR04',
        description: 'Sensor ultrasonico',
        active: true,
        published: true,
        createdAt: now(),
        updatedAt: now(),
      },
    ],
    skus: [
      {
        id: 100,
        productId: 1,
        skuCode: 'UNO-R3-ORIG',
        brand: 'Arduino',
        version: 'R3',
        isOriginal: true,
        voltage: '5V',
        referencePrice: decimal(12),
        minStock: 2,
        active: true,
        published: true,
        createdAt: now(),
        updatedAt: now(),
      },
      {
        id: 101,
        productId: 2,
        skuCode: 'HC-SR04-GEN',
        brand: 'Generic',
        version: 'V1',
        isOriginal: false,
        voltage: '5V',
        referencePrice: decimal(4.5),
        minStock: 5,
        active: true,
        published: true,
        createdAt: now(),
        updatedAt: now(),
      },
    ],
    customers: [
      {
        id: 10,
        fullName: 'Cliente Demo',
        phone: '0999999999',
        email: 'cliente@example.com',
        cedulaRuc: null,
        address: 'Guayaquil',
        active: true,
        createdAt: now(),
        updatedAt: now(),
      },
    ],
    suppliers: [
      {
        id: 20,
        name: 'Proveedor Central',
        phone: '0988888888',
        email: 'proveedor@example.com',
        address: 'Quito',
        active: true,
        createdAt: now(),
        updatedAt: now(),
      },
    ],
    purchases: [] as any[],
    purchaseItems: [] as any[],
    inventoryMovements: [] as any[],
    orders: [] as any[],
    orderItems: [] as any[],
    shippings: [] as any[],
    sales: [] as any[],
    saleItems: [] as any[],
    payments: [] as any[],
    productReturns: [] as any[],
    returnItems: [] as any[],
    auditLogs: [] as any[],
  };

  const roleById = (id: number) => state.roles.find((item) => item.id === id) ?? null;
  const userById = (id: number) => state.users.find((item) => item.id === id) ?? null;
  const categoryById = (id: number) =>
    state.categories.find((item) => item.id === id) ?? null;
  const productById = (id: number) => state.products.find((item) => item.id === id) ?? null;
  const skuById = (id: number) => state.skus.find((item) => item.id === id) ?? null;
  const customerById = (id: number) =>
    state.customers.find((item) => item.id === id) ?? null;
  const supplierById = (id: number) =>
    state.suppliers.find((item) => item.id === id) ?? null;
  const purchaseById = (id: number) =>
    state.purchases.find((item) => item.id === id) ?? null;
  const orderById = (id: number) => state.orders.find((item) => item.id === id) ?? null;
  const shippingByOrderId = (orderId: number) =>
    state.shippings.find((item) => item.orderId === orderId) ?? null;
  const saleById = (id: number) => state.sales.find((item) => item.id === id) ?? null;
  const saleByOrderId = (orderId: number) =>
    state.sales.find((item) => item.orderId === orderId) ?? null;
  const productReturnById = (id: number) =>
    state.productReturns.find((item) => item.id === id) ?? null;

  const hydrateUser = (user: any) =>
    user
      ? {
          ...user,
          role: roleById(user.roleId),
        }
      : null;

  const hydrateSku = (sku: any) => {
    if (!sku) return null;
    const product = productById(sku.productId);
    return {
      ...sku,
      product: product
        ? {
            ...product,
            category: categoryById(product.categoryId),
          }
        : null,
    };
  };

  const hydrateProduct = (product: any) =>
    product
      ? {
          ...product,
          category: categoryById(product.categoryId),
          skus: state.skus
            .filter((item) => item.productId === product.id)
            .map((item) => hydrateSku(item)),
        }
      : null;

  const hydrateMovement = (movement: any) => ({
    ...movement,
    sku: hydrateSku(skuById(movement.skuId)),
    createdBy: movement.createdById ? hydrateUser(userById(movement.createdById)) : null,
  });

  const hydratePurchase = (purchase: any) =>
    purchase
      ? {
          ...purchase,
          supplier: supplierById(purchase.supplierId),
          createdBy: hydrateUser(userById(purchase.createdById)),
          items: state.purchaseItems
            .filter((item) => item.purchaseId === purchase.id)
            .map((item) => ({ ...item, sku: hydrateSku(skuById(item.skuId)) })),
          movements: state.inventoryMovements
            .filter((item) => item.purchaseId === purchase.id)
            .map(hydrateMovement),
        }
      : null;

  const hydrateOrder = (order: any) =>
    order
      ? {
          ...order,
          customer: order.customerId ? customerById(order.customerId) : null,
          shipping: shippingByOrderId(order.id),
          sale: saleByOrderId(order.id),
          items: state.orderItems
            .filter((item) => item.orderId === order.id)
            .map((item) => ({ ...item, sku: hydrateSku(skuById(item.skuId)) })),
        }
      : null;

  const hydrateSale = (sale: any) =>
    sale
      ? {
          ...sale,
          customer: sale.customerId ? customerById(sale.customerId) : null,
          order: sale.orderId ? orderById(sale.orderId) : null,
          createdBy: hydrateUser(userById(sale.createdById)),
          items: state.saleItems
            .filter((item) => item.saleId === sale.id)
            .map((item) => ({ ...item, sku: hydrateSku(skuById(item.skuId)) })),
          payments: state.payments.filter((item) => item.saleId === sale.id),
          movements: state.inventoryMovements
            .filter((item) => item.saleId === sale.id)
            .map(hydrateMovement),
          returns: state.productReturns.filter((item) => item.saleId === sale.id),
        }
      : null;

  const hydrateReturn = (productReturn: any) =>
    productReturn
      ? {
          ...productReturn,
          sale: saleById(productReturn.saleId),
          createdBy: hydrateUser(userById(productReturn.createdById)),
          items: state.returnItems
            .filter((item) => item.returnId === productReturn.id)
            .map((item) => ({ ...item, sku: hydrateSku(skuById(item.skuId)) })),
          movements: state.inventoryMovements
            .filter((item) => item.returnId === productReturn.id)
            .map(hydrateMovement),
        }
      : null;

  const hydrateShipping = (shipping: any) =>
    shipping
      ? {
          ...shipping,
          order: orderById(shipping.orderId)
            ? {
                ...orderById(shipping.orderId),
                customer: customerById(orderById(shipping.orderId).customerId),
                items: state.orderItems.filter(
                  (item) => item.orderId === shipping.orderId,
                ),
              }
            : null,
        }
      : null;

  const hydrateAuditLog = (auditLog: any) => ({
    ...auditLog,
    user: auditLog.userId ? hydrateUser(userById(auditLog.userId)) : null,
  });

  const addInventoryMovements = (rows: any[]) => {
    rows.forEach((row) => {
      state.inventoryMovements.push({
        id: next('movement'),
        createdAt: now(),
        purchaseId: null,
        saleId: null,
        returnId: null,
        createdById: null,
        reasonCode: null,
        reason: null,
        ...row,
      });
    });
  };

  const prisma: any = {
    $queryRaw: async () => [{ ok: 1 }],
    $connect: async () => undefined,
    $disconnect: async () => undefined,
    $transaction: async (callback: (tx: any) => Promise<any>) =>
      callback({
        purchase: {
          update: async (args: any) => {
            const purchase = purchaseById(args.where.id);
            Object.assign(purchase, args.data, { updatedAt: now() });
            return hydratePurchase(purchase);
          },
        },
        sale: {
          update: async (args: any) => {
            const sale = saleById(args.where.id);
            Object.assign(sale, args.data, { updatedAt: now() });
            return hydrateSale(sale);
          },
          findUniqueOrThrow: async (args: any) => hydrateSale(saleById(args.where.id)),
        },
        productReturn: {
          create: async (args: any) => {
            const created = {
              id: next('productReturn'),
              saleId: args.data.saleId,
              createdById: args.data.createdById,
              reasonCode: args.data.reasonCode,
              reason: args.data.reason,
              createdAt: now(),
            };
            state.productReturns.push(created);
            args.data.items.create.forEach((item: any) => {
              state.returnItems.push({
                id: next('returnItem'),
                returnId: created.id,
                skuId: item.skuId,
                quantity: item.quantity,
                condition: item.condition,
                createdAt: now(),
              });
            });
            return hydrateReturn(created);
          },
          findUnique: async (args: any) => hydrateReturn(productReturnById(args.where.id)),
        },
        inventoryMovement: {
          createMany: async (args: any) => {
            addInventoryMovements(args.data);
            return { count: args.data.length };
          },
        },
      }),
  };

  Object.assign(prisma, {
    role: {
      findMany: async (args?: any) =>
        sortByOrderBy(state.roles.slice(), args?.orderBy, 'name'),
      findUnique: async (args: any) =>
        state.roles.find((item) => item.id === args.where.id) ?? null,
    },
    user: {
      findUnique: async (args: any) => {
        const user =
          args.where.id !== undefined
            ? userById(args.where.id)
            : state.users.find((item) => item.username === args.where.username) ?? null;
        return hydrateUser(user);
      },
      findFirst: async (args: any) =>
        hydrateUser(
          state.users.find((item) => {
            if (args.where?.id !== undefined && item.id !== args.where.id) return false;
            if (args.where?.active !== undefined && item.active !== args.where.active) return false;
            return true;
          }) ?? null,
        ),
    },
    category: {
      count: async () => state.categories.length,
      findMany: async (args?: any) => {
        const skip = args?.skip ?? 0;
        const take = args?.take ?? state.categories.length;
        return sortByOrderBy(
          state.categories.slice(),
          args?.orderBy,
          'name',
        ).slice(skip, skip + take);
      },
      findUnique: async (args: any) =>
        state.categories.find((item) => item.id === args.where.id) ?? null,
    },
    product: {
      count: async (args?: any) =>
        state.products.filter((item) =>
          args?.where?.categoryId !== undefined
            ? item.categoryId === args.where.categoryId
            : true,
        ).length,
      findMany: async (args?: any) => {
        const skip = args?.skip ?? 0;
        const take = args?.take ?? state.products.length;
        return sortByOrderBy(
          state.products.filter((item) =>
            args?.where?.categoryId !== undefined
              ? item.categoryId === args.where.categoryId
              : true,
          ),
          args?.orderBy,
          'name',
        )
          .slice(skip, skip + take)
          .map((item) => hydrateProduct(item));
      },
      findUnique: async (args: any) => hydrateProduct(productById(args.where.id)),
    },
    supplier: {
      findFirst: async (args: any) =>
        state.suppliers.find((item) => {
          if (args.where?.id !== undefined && item.id !== args.where.id) return false;
          if (args.where?.active !== undefined && item.active !== args.where.active) return false;
          return true;
        }) ?? null,
    },
    customer: {
      findFirst: async (args: any) =>
        state.customers.find((item) => {
          if (args.where?.id !== undefined && item.id !== args.where.id) return false;
          if (args.where?.active !== undefined && item.active !== args.where.active) return false;
          return true;
        }) ?? null,
    },
    sku: {
      count: async (args: any) =>
        state.skus.filter((item) => {
          if (args?.where?.active !== undefined && item.active !== args.where.active) {
            return false;
          }
          if (
            args?.where?.productId !== undefined &&
            item.productId !== args.where.productId
          ) {
            return false;
          }
          return true;
        }).length,
      findFirst: async (args: any) =>
        hydrateSku(
          state.skus.find((item) => {
            if (args.where?.id !== undefined && item.id !== args.where.id) return false;
            if (args.where?.active !== undefined && item.active !== args.where.active) return false;
            return true;
          }) ?? null,
        ),
      findMany: async (args: any) => {
        let items = [...state.skus];
        if (args?.where?.id?.in) {
          items = items.filter((item) => args.where.id.in.includes(item.id));
        }
        if (args?.where?.active !== undefined) {
          items = items.filter((item) => item.active === args.where.active);
        }
        if (args?.where?.productId !== undefined) {
          items = items.filter((item) => item.productId === args.where.productId);
        }
        return sortByOrderBy(items, args?.orderBy, 'skuCode').map((item) =>
          hydrateSku(item),
        );
      },
    },
  });

  Object.assign(prisma, {
    purchase: {
      create: async (args: any) => {
        const purchase = {
          id: next('purchase'),
          supplierId: args.data.supplierId,
          createdById: args.data.createdById,
          status: args.data.status,
          notes: args.data.notes,
          receivedAt: null,
          createdAt: now(),
          updatedAt: now(),
        };
        state.purchases.push(purchase);
        args.data.items.create.forEach((item: any) => {
          state.purchaseItems.push({
            id: next('purchaseItem'),
            purchaseId: purchase.id,
            skuId: item.skuId,
            quantity: item.quantity,
            unitCost: item.unitCost,
            createdAt: now(),
          });
        });
        return hydratePurchase(purchase);
      },
      findUnique: async (args: any) => hydratePurchase(purchaseById(args.where.id)),
      findMany: async (args?: any) =>
        state.purchases
          .filter((item) =>
            args?.where?.status?.in ? args.where.status.in.includes(item.status) : true,
          )
          .map((item) => hydratePurchase(item)),
    },
    inventoryMovement: {
      ...prisma.inventoryMovement,
      create: async (args: any) => {
        const movement = {
          id: next('movement'),
          createdAt: now(),
          purchaseId: null,
          saleId: null,
          returnId: null,
          ...args.data,
        };
        state.inventoryMovements.push(movement);
        return hydrateMovement(movement);
      },
      count: async (args?: any) =>
        state.inventoryMovements.filter((item) => {
          if (args?.where?.skuId !== undefined && item.skuId !== args.where.skuId) return false;
          if (args?.where?.type !== undefined && item.type !== args.where.type) return false;
          if (!matchesDateRange(item.createdAt, args?.where?.createdAt)) return false;
          return true;
        }).length,
      findMany: async (args?: any) => {
        const skip = args?.skip ?? 0;
        const take = args?.take ?? state.inventoryMovements.length;
        return sortByOrderBy(
          state.inventoryMovements.filter((item) => {
            if (args?.where?.skuId !== undefined && item.skuId !== args.where.skuId) return false;
            if (args?.where?.type !== undefined && item.type !== args.where.type) return false;
            if (!matchesDateRange(item.createdAt, args?.where?.createdAt)) return false;
            return true;
          }),
          args?.orderBy,
          'createdAt',
        )
          .slice(skip, skip + take)
          .map(hydrateMovement);
      },
      groupBy: async (args: any) => {
        const filtered = state.inventoryMovements.filter((item) => {
          if (args.where?.skuId?.in && !args.where.skuId.in.includes(item.skuId)) return false;
          if (args.where?.type !== undefined && item.type !== args.where.type) return false;
          if (!matchesDateRange(item.createdAt, args.where?.createdAt)) return false;
          return true;
        });

        if (args.by.includes('reasonCode')) {
          const grouped = new Map<string, any>();
          filtered.forEach((item) => {
            const key = item.reasonCode ?? 'null';
            const current = grouped.get(key) ?? { reasonCode: item.reasonCode, count: 0 };
            current.count += 1;
            grouped.set(key, current);
          });
          return Array.from(grouped.values()).map((item) => ({
            reasonCode: item.reasonCode,
            _count: { id: item.count },
          }));
        }

        if (args.by.length === 1 && args.by[0] === 'skuId') {
          const grouped = new Map<number, Date>();
          filtered.forEach((item) => {
            const current = grouped.get(item.skuId);
            if (!current || current < item.createdAt) grouped.set(item.skuId, item.createdAt);
          });
          return Array.from(grouped.entries()).map(([skuId, createdAt]) => ({
            skuId,
            _max: { createdAt },
          }));
        }

        const grouped = new Map<string, any>();
        filtered.forEach((item) => {
          const key = `${item.skuId}:${item.type}`;
          const current = grouped.get(key) ?? {
            skuId: item.skuId,
            type: item.type,
            quantity: 0,
          };
          current.quantity += item.quantity;
          grouped.set(key, current);
        });
        return Array.from(grouped.values()).map((item) => ({
          skuId: item.skuId,
          type: item.type,
          _sum: { quantity: item.quantity },
        }));
      },
    },
  });

  Object.assign(prisma, {
    order: {
      create: async (args: any) => {
        const order = {
          id: next('order'),
          customerId: args.data.customerId,
          channel: args.data.channel,
          status: args.data.status,
          notes: args.data.notes,
          confirmedAt: null,
          packedAt: null,
          shippedAt: null,
          deliveredAt: null,
          cancelledAt: null,
          createdAt: now(),
          updatedAt: now(),
        };
        state.orders.push(order);
        return hydrateOrder(order);
      },
      findUnique: async (args: any) => hydrateOrder(orderById(args.where.id)),
      findMany: async () => state.orders.map((item) => hydrateOrder(item)),
      update: async (args: any) => {
        const order = orderById(args.where.id);
        Object.assign(order, args.data, { updatedAt: now() });
        return hydrateOrder(order);
      },
    },
    orderItem: {
      create: async (args: any) => {
        state.orderItems.push({
          id: next('orderItem'),
          orderId: args.data.orderId,
          skuId: args.data.skuId,
          quantity: args.data.quantity,
          estimatedPrice: args.data.estimatedPrice,
          createdAt: now(),
        });
      },
      update: async (args: any) => {
        const item = state.orderItems.find((current) => current.id === args.where.id);
        Object.assign(item, args.data);
      },
      delete: async (args: any) => {
        const index = state.orderItems.findIndex((item) => item.id === args.where.id);
        if (index >= 0) state.orderItems.splice(index, 1);
      },
      groupBy: async (args: any) => {
        const grouped = new Map<number, number>();
        state.orderItems.forEach((item) => {
          const order = orderById(item.orderId);
          if (!order) return;
          if (args.where?.skuId?.in && !args.where.skuId.in.includes(item.skuId)) return;
          if (
            args.where?.order?.status?.in &&
            !args.where.order.status.in.includes(order.status)
          ) {
            return;
          }
          if (
            args.where?.order?.id?.not !== undefined &&
            order.id === args.where.order.id.not
          ) {
            return;
          }
          if (args.where?.order?.sale?.is === null && saleByOrderId(order.id)) return;
          grouped.set(item.skuId, (grouped.get(item.skuId) ?? 0) + item.quantity);
        });
        return Array.from(grouped.entries()).map(([skuId, quantity]) => ({
          skuId,
          _sum: { quantity },
        }));
      },
    },
    shipping: {
      create: async (args: any) => {
        const shipping = {
          id: next('shipping'),
          orderId: args.data.orderId,
          type: args.data.type,
          status: ShippingStatus.PENDIENTE,
          address: args.data.address,
          reference: args.data.reference,
          contact: args.data.contact,
          createdAt: now(),
          updatedAt: now(),
        };
        state.shippings.push(shipping);
        return hydrateShipping(shipping);
      },
      update: async (args: any) => {
        const shipping = shippingByOrderId(args.where.orderId);
        Object.assign(shipping, args.data, { updatedAt: now() });
        return hydrateShipping(shipping);
      },
    },
  });

  Object.assign(prisma, {
    sale: {
      ...prisma.sale,
      create: async (args: any) => {
        const sale = {
          id: next('sale'),
          customerId: args.data.customerId,
          orderId: args.data.orderId,
          createdById: args.data.createdById,
          status: args.data.status,
          notes: args.data.notes,
          closedAt: null,
          createdAt: now(),
          updatedAt: now(),
        };
        state.sales.push(sale);
        args.data.items.create.forEach((item: any) => {
          state.saleItems.push({
            id: next('saleItem'),
            saleId: sale.id,
            skuId: item.skuId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            createdAt: now(),
          });
        });
        return hydrateSale(sale);
      },
      findUnique: async (args: any) => hydrateSale(saleById(args.where.id)),
    },
    payment: {
      create: async (args: any) => {
        state.payments.push({
          id: next('payment'),
          saleId: args.data.saleId,
          method: args.data.method,
          amount: args.data.amount,
          reference: args.data.reference,
          createdAt: now(),
        });
      },
    },
    productReturn: {
      ...prisma.productReturn,
      count: async (args?: any) =>
        state.productReturns.filter((item) =>
          args?.where?.saleId !== undefined ? item.saleId === args.where.saleId : true,
        ).length,
      findMany: async (args?: any) => {
        const skip = args?.skip ?? 0;
        const take = args?.take ?? state.productReturns.length;
        return sortByOrderBy(
          state.productReturns.filter((item) =>
            args?.where?.saleId !== undefined ? item.saleId === args.where.saleId : true,
          ),
          args?.orderBy,
          'createdAt',
        )
          .slice(skip, skip + take)
          .map((item) => hydrateReturn(item));
      },
      findUnique: async (args: any) => hydrateReturn(productReturnById(args.where.id)),
    },
    returnItem: {
      groupBy: async (args: any) => {
        const grouped = new Map<number, number>();
        state.returnItems.forEach((item) => {
          const productReturn = productReturnById(item.returnId);
          if (!productReturn) return;
          if (
            args.where?.return?.saleId !== undefined &&
            productReturn.saleId !== args.where.return.saleId
          ) {
            return;
          }
          grouped.set(item.skuId, (grouped.get(item.skuId) ?? 0) + item.quantity);
        });
        return Array.from(grouped.entries()).map(([skuId, quantity]) => ({
          skuId,
          _sum: { quantity },
        }));
      },
    },
    auditLog: {
      create: async (args: any) => {
        state.auditLogs.push({
          id: next('audit'),
          createdAt: now(),
          ...args.data,
        });
      },
      count: async () => state.auditLogs.length,
      findMany: async (args: any) => {
        const skip = args.skip ?? 0;
        const take = args.take ?? state.auditLogs.length;
        return sortByOrderBy(
          state.auditLogs.slice(),
          args.orderBy,
          'createdAt',
        )
          .slice(skip, skip + take)
          .map(hydrateAuditLog);
      },
      findUnique: async (args: any) =>
        hydrateAuditLog(state.auditLogs.find((item) => item.id === args.where.id)),
    },
  });

  return {
    prisma,
    state,
  };
}
