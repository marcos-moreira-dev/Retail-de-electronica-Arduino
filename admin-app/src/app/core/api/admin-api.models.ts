export type AdminApiResponseMeta = {
  path: string;
  requestId: string;
  timestamp: string;
};

export type AdminApiSuccessResponse<T> = {
  ok: true;
  data: T;
  meta: AdminApiResponseMeta;
};

export type AdminApiErrorResponse = {
  ok: false;
  errorCode: string;
  message: string;
  details?: unknown;
  path: string;
  timestamp: string;
  requestId: string;
};

export type AdminApiResponse<T> = AdminApiSuccessResponse<T> | AdminApiErrorResponse;

export type AdminRoleName = 'ADMIN' | 'VENDEDOR' | 'BODEGA';
export type AdminOrderChannel = 'WEB' | 'WHATSAPP' | 'MOSTRADOR';
export type AdminOrderStatus =
  | 'BORRADOR'
  | 'CONFIRMADO'
  | 'EMPACADO'
  | 'ENVIADO'
  | 'ENTREGADO'
  | 'CANCELADO';
export type AdminSaleStatus = 'ABIERTA' | 'CERRADA';
export type AdminShippingType = 'ENVIO' | 'RETIRO';
export type AdminShippingStatus = 'PENDIENTE' | 'EN_RUTA' | 'ENTREGADO';
export type AdminPurchaseStatus = 'REGISTRADA' | 'RECIBIDA' | 'ANULADA';
export type AdminMovementType = 'ENTRADA' | 'SALIDA' | 'AJUSTE' | 'DEVOLUCION';
export type AdminPaymentMethod = 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA';
export type AdminReturnReasonCode =
  | 'FALLA_TECNICA'
  | 'ERROR_DESPACHO'
  | 'INCOMPATIBILIDAD'
  | 'CAMBIO_DECISION'
  | 'OTRO';
export type AdminReturnCondition = 'NUEVO' | 'USADO' | 'DEFECTUOSO';
export type AdminInventoryReasonCode =
  | 'RECEPCION_COMPRA'
  | 'CIERRE_VENTA'
  | 'AJUSTE_MANUAL'
  | 'DEVOLUCION_CLIENTE'
  | 'OTRO';

export type AdminLoginPayload = {
  username: string;
  password: string;
};

export type AdminSessionUser = {
  id: number;
  name: string;
  username: string;
  role: AdminRoleName;
  active: boolean;
};

export type AdminCurrentUser = {
  id: number;
  roleId: number;
  role: {
    id: number;
    name: AdminRoleName;
  };
  name: string;
  username: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminLoginResponse = {
  accessToken: string;
  user: AdminSessionUser;
};

export type AdminRole = {
  id: number;
  name: AdminRoleName;
  createdAt: string;
};

export type AdminUser = {
  id: number;
  roleId: number;
  role: {
    id: number;
    name: AdminRoleName;
  };
  name: string;
  username: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminUserListResponse = {
  items: AdminUser[];
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
};

export type CreateAdminUserPayload = {
  roleId: number;
  name: string;
  username: string;
  password: string;
  active?: boolean;
};

export type UpdateAdminUserPayload = {
  roleId?: number;
  name?: string;
  username?: string;
  password?: string;
  active?: boolean;
};

export type AdminDashboardSummary = {
  range: {
    from: string | null;
    to: string | null;
  };
  kpis: {
    totalRevenue: number;
    totalCollected: number;
    pendingBalance: number;
    closedSales: number;
    averageTicket: number | null;
    medianTicket: number | null;
    ticketStdDev: number | null;
    totalOrders: number;
    webOrders: number;
    pendingOrders: number;
    pendingWebOrders: number;
    pendingPurchases: number;
    lowStockSkus: number;
    returnDocuments: number;
    returnRatePct: number;
  };
  modes: {
    paymentMethod: {
      value: string | null;
      frequency: number;
      ties: string[];
    };
    orderChannel: {
      value: string | null;
      frequency: number;
      ties: string[];
    };
  };
  leadTimes: {
    purchaseReceptionHours: {
      average: number | null;
      median: number | null;
    };
    deliveryHours: {
      average: number | null;
      median: number | null;
    };
  };
};

export type AdminDashboardAlert = {
  type: 'LOW_STOCK' | 'ORDER_STALLED' | 'PURCHASE_PENDING';
  severity: 'critical' | 'warning' | 'info';
  entityType: 'sku' | 'order' | 'purchase';
  entityId: number;
  title: string;
  summary: string;
  occurredAt: string;
  metrics: Record<string, number | string | null>;
};

export type AdminDashboardAlerts = {
  thresholds: {
    pendingOrderHours: number;
    pendingPurchaseDays: number;
    lowStockMargin: number;
  };
  totals: {
    total: number;
    critical: number;
    warning: number;
    info: number;
  };
  items: AdminDashboardAlert[];
};

export type AdminOrderCustomer = {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
};

export type AdminOrderShipping = {
  id: number;
  type: AdminShippingType;
  status: AdminShippingStatus;
  address: string | null;
  reference: string | null;
  contact: string | null;
  contactEmail: string | null;
  estimatedDeliveryLabel: string | null;
  estimatedMinHours: number | null;
  estimatedMaxHours: number | null;
};

export type AdminShippingDetail = AdminOrderShipping & {
  orderId: number;
  order: {
    id: number;
    publicCode: string | null;
    channel: AdminOrderChannel;
    status: AdminOrderStatus;
    checkoutPlacedAt: string | null;
    customer: AdminOrderCustomer | null;
    items: Array<{
      id: number;
      skuId: number;
      quantity: number;
      estimatedPrice: string | null;
    }>;
  };
};

export type AdminOrderSaleSummary = {
  id: number;
  status: string;
};

export type AdminOrderItemList = {
  id: number;
  skuId: number;
  quantity: number;
  estimatedPrice: string | null;
};

export type AdminOrderItemDetail = AdminOrderItemList & {
  sku: {
    id: number;
    skuCode: string;
    brand: string | null;
    version: string | null;
    product: {
      id: number;
      name: string;
      category: {
        id: number;
        name: string;
      };
    };
  };
};

export type AdminOrderListItem = {
  id: number;
  customerId: number | null;
  publicCode: string | null;
  channel: AdminOrderChannel;
  status: AdminOrderStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  checkoutPlacedAt: string | null;
  confirmedAt: string | null;
  packedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  customer: AdminOrderCustomer | null;
  shipping: AdminOrderShipping | null;
  sale: AdminOrderSaleSummary | null;
  items: AdminOrderItemList[];
};

export type AdminOrderDetail = Omit<AdminOrderListItem, 'items'> & {
  items: AdminOrderItemDetail[];
};

export type AdminOrderListResponse = {
  items: AdminOrderListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AdminPaginatedResponse<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type UpdateAdminOrderStatusPayload = {
  status: AdminOrderStatus;
  reason?: string;
};

export type CreateAdminOrderPayload = {
  customerId?: number;
  channel?: AdminOrderChannel;
  notes?: string;
  items?: AddAdminOrderItemPayload[];
};

export type UpdateAdminOrderPayload = {
  customerId?: number;
  channel?: AdminOrderChannel;
  notes?: string;
};

export type AddAdminOrderItemPayload = {
  skuId: number;
  quantity: number;
  estimatedPrice?: number;
};

export type UpdateAdminOrderItemPayload = {
  quantity?: number;
  estimatedPrice?: number;
};

export type CreateAdminOrderShippingPayload = {
  type?: AdminShippingType;
  address?: string;
  reference?: string;
  contact?: string;
};

export type UpdateAdminOrderShippingPayload = {
  type?: AdminShippingType;
  status?: AdminShippingStatus;
  address?: string;
  reference?: string;
  contact?: string;
};

export type CreateAdminInventoryAdjustmentPayload = {
  skuId: number;
  quantity: number;
  reasonCode?: AdminInventoryReasonCode;
  reason?: string;
};

export type AdminInventoryStockItem = {
  skuId: number;
  skuCode: string;
  brand: string | null;
  version: string | null;
  isOriginal: boolean;
  referencePrice: string | null;
  minStock: number;
  belowMinStock: boolean;
  product: {
    id: number;
    name: string;
    category: {
      id: number;
      name: string;
    };
  };
  stock: number;
};

export type AdminInventoryMovement = {
  id: number;
  skuId: number;
  type: AdminMovementType;
  quantity: number;
  reason: string | null;
  reasonCode: AdminInventoryReasonCode | null;
  purchaseId: number | null;
  saleId: number | null;
  returnId: number | null;
  createdAt: string;
  createdBy: {
    id: number;
    name: string;
    username: string;
    role?: AdminRoleName | null;
  } | null;
  sku: {
    id: number;
    skuCode: string;
    product: {
      id: number;
      name: string;
      category: {
        id: number;
        name: string;
      };
    };
  };
};

export type AdminInventoryListResponse<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AdminPurchaseItem = {
  id: number;
  skuId: number;
  quantity: number;
  unitCost: string;
};

export type AdminPurchaseItemDetail = AdminPurchaseItem & {
  sku: {
    id: number;
    skuCode: string;
    product: {
      id: number;
      name: string;
      category: {
        id: number;
        name: string;
      };
    };
  };
};

export type AdminPurchaseListItem = {
  id: number;
  supplierId: number;
  createdById: number;
  status: AdminPurchaseStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  receivedAt: string | null;
  supplier: {
    id: number;
    name: string;
    phone: string | null;
  };
  createdBy: {
    id: number;
    name: string;
    username: string;
    role: {
      id: number;
      name: AdminRoleName;
    };
  };
  items: AdminPurchaseItem[];
};

export type AdminPurchaseDetail = Omit<AdminPurchaseListItem, 'items'> & {
  items: AdminPurchaseItemDetail[];
  movements: Array<{
    id: number;
    type: AdminMovementType;
    skuId: number;
    quantity: number;
    reasonCode: AdminInventoryReasonCode;
    reason: string | null;
  }>;
};

export type AdminPurchaseListResponse = {
  items: AdminPurchaseListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type UpdateAdminPurchaseStatusPayload = {
  status: AdminPurchaseStatus;
  reason?: string;
};

export type CreateAdminPurchaseItemPayload = {
  skuId: number;
  quantity: number;
  unitCost: number;
};

export type CreateAdminPurchasePayload = {
  supplierId: number;
  notes?: string;
  items: CreateAdminPurchaseItemPayload[];
};

export type AdminCategory = {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateAdminCategoryPayload = {
  name: string;
  description?: string;
  published?: boolean;
};

export type UpdateAdminCategoryPayload = {
  name?: string;
  description?: string;
  published?: boolean;
};

export type AdminProductCategory = {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
  published: boolean;
};

export type AdminProductSkuSummary = {
  id: number;
  productId: number;
  skuCode: string;
  brand: string | null;
  version: string | null;
  isOriginal: boolean;
  voltage: string | null;
  referencePrice: string | null;
  minStock: number;
  active: boolean;
  published: boolean;
};

export type AdminProduct = {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  active: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  category: AdminProductCategory;
};

export type AdminProductDetail = AdminProduct & {
  skus: AdminProductSkuSummary[];
};

export type CreateAdminProductPayload = {
  categoryId: number;
  name: string;
  description?: string;
  published?: boolean;
};

export type UpdateAdminProductPayload = {
  categoryId?: number;
  name?: string;
  description?: string;
  published?: boolean;
};

export type AdminSkuProductCategory = {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
  published: boolean;
};

export type AdminSkuProduct = {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  active: boolean;
  published: boolean;
  category: AdminSkuProductCategory;
};

export type AdminSku = {
  id: number;
  productId: number;
  skuCode: string;
  brand: string | null;
  version: string | null;
  isOriginal: boolean;
  voltage: string | null;
  referencePrice: string | null;
  minStock: number;
  active: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  product: AdminSkuProduct;
};

export type CreateAdminSkuPayload = {
  productId: number;
  skuCode: string;
  brand?: string;
  version?: string;
  isOriginal?: boolean;
  voltage?: string;
  referencePrice?: number;
  minStock?: number;
  published?: boolean;
};

export type UpdateAdminSkuPayload = {
  productId?: number;
  skuCode?: string;
  brand?: string;
  version?: string;
  isOriginal?: boolean;
  voltage?: string;
  referencePrice?: number;
  minStock?: number;
  published?: boolean;
};

export type AdminSaleCustomer = {
  id: number;
  fullName: string;
  phone: string | null;
  email?: string | null;
  cedulaRuc?: string | null;
};

export type AdminSaleOrder = {
  id: number;
  channel: AdminOrderChannel;
};

export type AdminSaleCreatedBy = {
  id: number;
  name: string;
  username: string;
  role: {
    id: number;
    name: AdminRoleName;
  };
};

export type AdminSaleItem = {
  id: number;
  skuId: number;
  quantity: number;
  unitPrice: string;
  discount: string;
};

export type AdminSaleItemDetail = AdminSaleItem & {
  sku: {
    id: number;
    skuCode: string;
    brand: string | null;
    version: string | null;
    product: {
      id: number;
      name: string;
      category: {
        id: number;
        name: string;
      };
    };
  };
};

export type AdminSalePayment = {
  id: number;
  method: AdminPaymentMethod;
  amount: string;
  reference: string | null;
  createdAt: string;
};

export type AdminSaleMovement = {
  id: number;
  skuId: number;
  type: AdminMovementType;
  quantity: number;
  reason: string | null;
  reasonCode: AdminInventoryReasonCode;
  createdAt: string;
  createdBy: {
    id: number;
    name: string;
    username: string;
  } | null;
};

export type AdminSaleReturn = {
  id: number;
  reasonCode: AdminReturnReasonCode | null;
};

export type AdminSaleReturnCreatedBy = {
  id: number;
  name: string;
  username: string;
  role: {
    id: number;
    name: AdminRoleName;
  };
};

export type AdminSaleReturnItem = {
  id: number;
  skuId: number;
  quantity: number;
  condition: AdminReturnCondition;
};

export type AdminSaleReturnListItem = {
  id: number;
  saleId: number;
  createdById: number;
  reasonCode: AdminReturnReasonCode;
  reason: string | null;
  createdAt: string;
  createdBy: AdminSaleReturnCreatedBy;
  items: AdminSaleReturnItem[];
};

export type AdminSaleReturnMovement = {
  id: number;
  type: AdminMovementType;
  skuId: number;
  quantity: number;
  reasonCode: AdminInventoryReasonCode;
  reason: string | null;
};

export type AdminSaleReturnDetail = AdminSaleReturnListItem & {
  sale: {
    id: number;
    status: AdminSaleStatus;
  };
  items: Array<
    AdminSaleReturnItem & {
      sku: {
        id: number;
        skuCode: string;
        product: {
          id: number;
          name: string;
          category: {
            id: number;
            name: string;
          };
        };
      };
    }
  >;
  movements: AdminSaleReturnMovement[];
};

export type CreateAdminSaleReturnPayload = {
  reasonCode?: AdminReturnReasonCode;
  reason?: string;
  items: Array<{
    skuId: number;
    quantity: number;
    condition?: AdminReturnCondition;
  }>;
};

export type AdminSaleListItem = {
  id: number;
  customerId: number | null;
  orderId: number | null;
  createdById: number;
  status: AdminSaleStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  customer: AdminSaleCustomer | null;
  order: AdminSaleOrder | null;
  createdBy: AdminSaleCreatedBy;
  items: AdminSaleItem[];
  payments: AdminSalePayment[];
};

export type AdminSaleDetail = Omit<AdminSaleListItem, 'items'> & {
  items: AdminSaleItemDetail[];
  movements: AdminSaleMovement[];
  returns: AdminSaleReturn[];
};

export type UpdateAdminSaleStatusPayload = {
  status: AdminSaleStatus;
  reason?: string;
};

export type AddAdminSalePaymentPayload = {
  method: AdminPaymentMethod;
  amount: number;
  reference?: string;
};

export type CreateAdminSaleItemPayload = {
  skuId: number;
  quantity: number;
  unitPrice: number;
  discount?: number;
};

export type CreateAdminSalePayload = {
  customerId?: number;
  orderId?: number;
  notes?: string;
  items: CreateAdminSaleItemPayload[];
};

export type AdminCustomer = {
  id: number;
  fullName: string;
  phone: string | null;
  email: string | null;
  cedulaRuc: string | null;
  address: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateAdminCustomerPayload = {
  fullName: string;
  phone?: string;
  email?: string;
  cedulaRuc?: string;
  address?: string;
};

export type UpdateAdminCustomerPayload = {
  fullName?: string;
  phone?: string;
  email?: string;
  cedulaRuc?: string;
  address?: string;
};

export type AdminSupplier = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateAdminSupplierPayload = {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
};

export type UpdateAdminSupplierPayload = {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
};

export type AdminReportsDateRange = {
  from: string | null;
  to: string | null;
};

export type AdminReportSalesDaily = AdminReportsDateRange & {
  items: Array<{
    day: string;
    totalSales: number;
    itemsTotal: number;
    paidTotal: number;
  }>;
};

export type AdminReportTopProducts = AdminReportsDateRange & {
  mode: 'units' | 'money';
  limit: number;
  items: Array<{
    productId: number;
    productName: string;
    skuId: number;
    skuCode: string;
    unitsSold: number;
    moneySold: number;
  }>;
};

export type AdminReportLowStock = {
  threshold: number | null;
  mode: string;
  items: Array<{
    skuId: number;
    skuCode: string;
    productId: number;
    productName: string | null;
    currentStock: number;
    minStock: number;
    effectiveThreshold: number;
  }>;
};

export type AdminReportTopCustomers = AdminReportsDateRange & {
  limit: number;
  items: Array<{
    customerId: number;
    fullName: string;
    phone: string | null;
    totalSales: number;
    moneySpent: number;
  }>;
};

export type AdminReportPendingOrders = {
  channel: AdminOrderChannel;
  statuses: AdminOrderStatus[];
  total: number;
  items: Array<{
    orderId: number;
    publicCode: string | null;
    channel: AdminOrderChannel;
    status: AdminOrderStatus;
    createdAt: string;
    updatedAt: string;
    checkoutPlacedAt: string | null;
    confirmedAt: string | null;
    packedAt: string | null;
    shippedAt: string | null;
    deliveredAt: string | null;
    cancelledAt: string | null;
    customer: AdminOrderCustomer | null;
    notes: string | null;
    itemsCount: number;
    items: Array<{
      id: number;
      skuId: number;
      skuCode: string | null;
      productName: string | null;
      quantity: number;
      estimatedPrice: number | null;
    }>;
    shipping: AdminOrderShipping | null;
  }>;
};

export type AdminAuditLog = {
  id: number;
  module: string;
  action: string;
  entityType: string;
  entityId: number | null;
  summary: string;
  requestId: string | null;
  userId: number | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user: {
    id: number;
    name: string;
    username: string;
    role: {
      id: number;
      name: AdminRoleName;
    };
  } | null;
};
