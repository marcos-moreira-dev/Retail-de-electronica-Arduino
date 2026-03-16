import { ShippingType } from '@prisma/client';

export type DeliveryEstimate = {
  shippingType: ShippingType;
  label: string;
  minHours: number;
  maxHours: number;
};

export type CheckoutLine = {
  skuId: number;
  skuCode: string;
  productName: string;
  quantity: number;
  unitPrice: string;
  subtotal: string;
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
    estimatedDelivery: DeliveryEstimate;
  };
  items: CheckoutLine[];
  totals: {
    subtotal: string;
    shippingCost: string;
    total: string;
  };
  downloadUrl: string;
  pdfDownloadUrl: string;
};
