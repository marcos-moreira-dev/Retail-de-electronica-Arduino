import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ShippingType } from '@prisma/client';

class StorefrontCategorySummaryDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Placas' })
  name: string;

  @ApiPropertyOptional({ example: 'Microcontroladores y placas base', nullable: true })
  description: string | null;

  @ApiProperty({ example: 8 })
  productCount: number;
}

class StorefrontProductCategoryDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Placas' })
  name: string;
}

export class StorefrontProductListItemDto {
  @ApiProperty({ example: 2 })
  id: number;

  @ApiProperty({ example: 'Arduino Uno R3' })
  name: string;

  @ApiPropertyOptional({ example: 'Placa compatible para prototipos', nullable: true })
  description: string | null;

  @ApiProperty({ type: StorefrontProductCategoryDto })
  category: StorefrontProductCategoryDto;

  @ApiProperty({ example: 3 })
  skuCount: number;

  @ApiPropertyOptional({ example: '18.50', nullable: true })
  minReferencePrice: string | null;

  @ApiPropertyOptional({ example: '22.00', nullable: true })
  maxReferencePrice: string | null;

  @ApiProperty({ example: true })
  hasStock: boolean;

  @ApiProperty({
    enum: ['OUT_OF_STOCK', 'LOW_STOCK', 'IN_STOCK'],
    example: 'IN_STOCK',
  })
  availabilityStatus: 'OUT_OF_STOCK' | 'LOW_STOCK' | 'IN_STOCK';
}

class StorefrontProductCategoryDetailDto extends StorefrontProductCategoryDto {
  @ApiPropertyOptional({ example: 'Microcontroladores y placas base', nullable: true })
  description: string | null;
}

class StorefrontSkuDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiPropertyOptional({ example: 'Arduino', nullable: true })
  brand: string | null;

  @ApiPropertyOptional({ example: 'R3', nullable: true })
  version: string | null;

  @ApiProperty({ example: true })
  isOriginal: boolean;

  @ApiPropertyOptional({ example: '5V', nullable: true })
  voltage: string | null;

  @ApiPropertyOptional({ example: '19.90', nullable: true })
  referencePrice: string | null;

  @ApiProperty({
    enum: ['OUT_OF_STOCK', 'LOW_STOCK', 'IN_STOCK'],
    example: 'LOW_STOCK',
  })
  availabilityStatus: 'OUT_OF_STOCK' | 'LOW_STOCK' | 'IN_STOCK';

  @ApiProperty({ example: true })
  canPurchase: boolean;
}

export class StorefrontProductDetailDto extends StorefrontProductListItemDto {
  @ApiProperty({ type: StorefrontProductCategoryDetailDto })
  declare category: StorefrontProductCategoryDetailDto;

  @ApiProperty({ type: [StorefrontSkuDto] })
  skus: StorefrontSkuDto[];
}

class CheckoutCustomerDto {
  @ApiProperty({ example: 'Juan Perez' })
  name: string;

  @ApiPropertyOptional({ example: 'juan@example.com', nullable: true })
  email: string | null;

  @ApiProperty({ example: '0991234567' })
  phone: string;
}

class DeliveryEstimateDto {
  @ApiProperty({ enum: ShippingType, example: ShippingType.ENVIO })
  shippingType: ShippingType;

  @ApiProperty({ example: 'Entrega estimada entre 24 y 48 horas.' })
  label: string;

  @ApiProperty({ example: 24 })
  minHours: number;

  @ApiProperty({ example: 48 })
  maxHours: number;
}

class CheckoutShippingDto {
  @ApiProperty({ enum: ShippingType, example: ShippingType.ENVIO })
  type: ShippingType;

  @ApiPropertyOptional({ example: 'Quito, La Magdalena', nullable: true })
  address: string | null;

  @ApiPropertyOptional({ example: 'Frente al parque central', nullable: true })
  reference: string | null;

  @ApiProperty({ type: DeliveryEstimateDto })
  estimatedDelivery: DeliveryEstimateDto;
}

class CheckoutLineDto {
  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiProperty({ example: 'Arduino Uno R3' })
  productName: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: '19.90' })
  unitPrice: string;

  @ApiProperty({ example: '39.80' })
  subtotal: string;
}

class CheckoutTotalsDto {
  @ApiProperty({ example: '39.80' })
  subtotal: string;

  @ApiProperty({ example: '0.00' })
  shippingCost: string;

  @ApiProperty({ example: '39.80' })
  total: string;
}

export class CheckoutSimulationResponseDto {
  @ApiProperty({ example: 'SIM-20260306-ABC123' })
  simulationId: string;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  generatedAt: string;

  @ApiProperty({ example: 'ORDEN_SIMULADA' })
  documentType: 'ORDEN_SIMULADA';

  @ApiProperty({
    example:
      'Documento simulado para cotizacion. No constituye factura fiscal ni pago confirmado.',
  })
  legalDisclaimer: string;

  @ApiProperty({ type: CheckoutCustomerDto })
  customer: CheckoutCustomerDto;

  @ApiProperty({ type: CheckoutShippingDto })
  shipping: CheckoutShippingDto;

  @ApiProperty({ type: [CheckoutLineDto] })
  items: CheckoutLineDto[];

  @ApiProperty({ type: CheckoutTotalsDto })
  totals: CheckoutTotalsDto;

  @ApiProperty({
    example: '/api/v1/storefront/checkout/simulations/SIM-20260306-ABC123/download',
  })
  downloadUrl: string;

  @ApiProperty({
    example:
      '/api/v1/storefront/checkout/simulations/SIM-20260306-ABC123/download.pdf',
  })
  pdfDownloadUrl: string;
}

export { StorefrontCategorySummaryDto };
