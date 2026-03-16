export type ApiResponseMeta = {
  path: string;
  requestId: string;
  timestamp: string;
};

export type ApiSuccessResponse<T> = {
  ok: true;
  data: T;
  meta: ApiResponseMeta;
};

export type ApiErrorResponse = {
  ok: false;
  errorCode: string;
  message: string;
  details?: unknown;
  path: string;
  timestamp: string;
  requestId: string;
};

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type AvailabilityStatus = 'OUT_OF_STOCK' | 'LOW_STOCK' | 'IN_STOCK';
export type ShippingType = 'ENVIO' | 'RETIRO';
export type ShippingStatus = 'PENDIENTE' | 'EN_RUTA' | 'ENTREGADO';
export type OrderStatus =
  | 'BORRADOR'
  | 'CONFIRMADO'
  | 'EMPACADO'
  | 'ENVIADO'
  | 'ENTREGADO'
  | 'CANCELADO';

export type StorefrontCategorySummary = {
  id: number;
  name: string;
  description: string | null;
  productCount: number;
};

export type StorefrontProductCategory = {
  id: number;
  name: string;
  description?: string | null;
};

export type StorefrontProductListItem = {
  id: number;
  name: string;
  description: string | null;
  category: StorefrontProductCategory;
  skuCount: number;
  minReferencePrice: string | null;
  maxReferencePrice: string | null;
  hasStock: boolean;
  availabilityStatus: AvailabilityStatus;
};

export type StorefrontSku = {
  id: number;
  skuCode: string;
  brand: string | null;
  version: string | null;
  isOriginal: boolean;
  voltage: string | null;
  referencePrice: string | null;
  availabilityStatus: AvailabilityStatus;
  canPurchase: boolean;
};

export type StorefrontProductDetail = StorefrontProductListItem & {
  category: StorefrontProductCategory;
  skus: StorefrontSku[];
};

export type StorefrontProductListResponse = {
  items: StorefrontProductListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type StorefrontCustomerAccount = {
  id: number;
  provider: 'GOOGLE';
  email: string;
  emailVerified: boolean;
  avatarUrl: string | null;
};

export type StorefrontCustomerProfile = {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  address: string | null;
};

export type StorefrontCheckoutDefaults = {
  contactPhone: string | null;
  contactEmail: string;
  shippingAddress: string | null;
  shippingReference: string | null;
  preferredAddressId: number | null;
};

export type StorefrontCustomerSessionResponse = {
  accessToken: string;
  account: StorefrontCustomerAccount;
  customer: StorefrontCustomerProfile;
  checkoutDefaults: StorefrontCheckoutDefaults;
};

export type StorefrontCustomerProfileResponse = Omit<
  StorefrontCustomerSessionResponse,
  'accessToken'
>;

export type StorefrontCustomerAddress = {
  id: number;
  label: string | null;
  recipientName: string | null;
  phone: string | null;
  address: string;
  reference: string | null;
  preferred: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type StorefrontCartItem = {
  skuId: number;
  skuCode: string;
  product: {
    id: number;
    name: string;
  };
  brand: string | null;
  version: string | null;
  quantity: number;
  unitPrice: string | null;
  subtotal: string | null;
  availabilityStatus: AvailabilityStatus;
  canCheckout: boolean;
};

export type StorefrontCart = {
  cartId: number;
  items: StorefrontCartItem[];
  totals: {
    totalItems: number;
    subtotal: string;
  };
};

export type StorefrontOrderTimelineItem = {
  key: string;
  label: string;
  completed: boolean;
  occurredAt: string | null;
};

export type StorefrontOrderShipping = {
  type: ShippingType;
  status: ShippingStatus;
  address: string | null;
  reference: string | null;
  contact: string | null;
  contactEmail: string | null;
  estimatedDelivery: {
    shippingType: ShippingType;
    label: string;
    minHours: number;
    maxHours: number;
  };
};

export type StorefrontOrderItem = {
  skuId: number;
  skuCode: string;
  productName: string;
  quantity: number;
  estimatedPrice: string | null;
  subtotal: string | null;
};

export type StorefrontOrder = {
  id: number;
  publicCode: string;
  channel: 'WEB';
  status: OrderStatus;
  createdAt: string;
  checkoutPlacedAt: string | null;
  confirmedAt: string | null;
  packedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  notes: string | null;
  customer: {
    id: number;
    fullName: string;
    email: string | null;
    phone: string | null;
  };
  shipping: StorefrontOrderShipping;
  items: StorefrontOrderItem[];
  totals: {
    subtotal: string;
    shippingCost: string;
    total: string;
  };
  timeline: StorefrontOrderTimelineItem[];
  downloadUrl: string;
  pdfDownloadUrl: string;
};

export type StorefrontOrderTracking = {
  publicCode: string;
  status: OrderStatus;
  shipping: StorefrontOrderShipping;
  timeline: StorefrontOrderTimelineItem[];
};

export type StorefrontOrderListResponse = {
  items: StorefrontOrder[];
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
};

export type GoogleLoginPayload = {
  idToken: string;
};

export type UpdateStorefrontProfilePayload = {
  fullName?: string;
  phone?: string;
  address?: string;
};

export type CreateStorefrontAddressPayload = {
  label?: string;
  recipientName?: string;
  phone?: string;
  address: string;
  reference?: string;
  preferred?: boolean;
};

export type UpdateStorefrontAddressPayload = {
  label?: string;
  recipientName?: string;
  phone?: string;
  address?: string;
  reference?: string;
};

export type SetStorefrontCartItemPayload = {
  skuId: number;
  quantity: number;
};

export type CreateStorefrontOrderPayload = {
  contactPhone?: string;
  shippingType: ShippingType;
  addressId?: number;
  address?: string;
  reference?: string;
  notes?: string;
};

export type SimulateCheckoutPayload = {
  customerName: string;
  customerEmail?: string;
  contactPhone: string;
  shippingType?: ShippingType;
  address?: string;
  reference?: string;
  notes?: string;
  items: Array<{
    skuId: number;
    quantity: number;
  }>;
};

export type CheckoutSimulation = {
  simulationId: string;
  generatedAt: string;
  documentType: 'ORDEN_SIMULADA';
  legalDisclaimer: string;
  customer: {
    name: string;
    email: string | null;
    phone: string;
  };
  shipping: {
    type: ShippingType;
    address: string | null;
    reference: string | null;
    estimatedDelivery: {
      shippingType: ShippingType;
      label: string;
      minHours: number;
      maxHours: number;
    };
  };
  items: Array<{
    skuId: number;
    skuCode: string;
    productName: string;
    quantity: number;
    unitPrice: string;
    subtotal: string;
  }>;
  totals: {
    subtotal: string;
    shippingCost: string;
    total: string;
  };
  downloadUrl: string;
  pdfDownloadUrl: string;
};
