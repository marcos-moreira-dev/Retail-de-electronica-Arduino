import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class StorefrontCartItemProductDto {
  @ApiProperty({ example: 50 })
  id: number;

  @ApiProperty({ example: 'Sensor ultrasónico HC-SR04' })
  name: string;
}

class StorefrontCartItemDto {
  @ApiProperty({ example: 100 })
  skuId: number;

  @ApiProperty({ example: 'HC-SR04-ORIG' })
  skuCode: string;

  @ApiProperty({ type: StorefrontCartItemProductDto })
  product: StorefrontCartItemProductDto;

  @ApiPropertyOptional({ example: 'ElectroMakers', nullable: true })
  brand: string | null;

  @ApiPropertyOptional({ example: 'v2', nullable: true })
  version: string | null;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiPropertyOptional({ example: '3.50', nullable: true })
  unitPrice: string | null;

  @ApiPropertyOptional({ example: '7.00', nullable: true })
  subtotal: string | null;

  @ApiProperty({
    enum: ['OUT_OF_STOCK', 'LOW_STOCK', 'IN_STOCK'],
    example: 'IN_STOCK',
  })
  availabilityStatus: 'OUT_OF_STOCK' | 'LOW_STOCK' | 'IN_STOCK';

  @ApiProperty({ example: true })
  canCheckout: boolean;
}

class StorefrontCartTotalsDto {
  @ApiProperty({ example: 3 })
  totalItems: number;

  @ApiProperty({ example: '9.80' })
  subtotal: string;
}

export class StorefrontCartResponseDto {
  @ApiProperty({ example: 1 })
  cartId: number;

  @ApiProperty({ type: [StorefrontCartItemDto] })
  items: StorefrontCartItemDto[];

  @ApiProperty({ type: StorefrontCartTotalsDto })
  totals: StorefrontCartTotalsDto;
}
