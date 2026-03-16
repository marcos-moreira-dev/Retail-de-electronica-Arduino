import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class ProductCategoryResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Placas' })
  name: string;

  @ApiPropertyOptional({ example: 'Microcontroladores y placas base', nullable: true })
  description: string | null;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty({ example: true })
  published: boolean;
}

class ProductSkuResponseDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 2 })
  productId: number;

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

  @ApiProperty({ example: 5 })
  minStock: number;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty({ example: true })
  published: boolean;
}

export class ProductSummaryResponseDto {
  @ApiProperty({ example: 2 })
  id: number;

  @ApiProperty({ example: 1 })
  categoryId: number;

  @ApiProperty({ example: 'Arduino Uno R3' })
  name: string;

  @ApiPropertyOptional({ example: 'Placa compatible para prototipos', nullable: true })
  description: string | null;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty({ example: false })
  published: boolean;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  updatedAt: string;

  @ApiProperty({ type: ProductCategoryResponseDto })
  category: ProductCategoryResponseDto;
}

export class ProductDetailResponseDto extends ProductSummaryResponseDto {
  @ApiProperty({ type: [ProductSkuResponseDto] })
  skus: ProductSkuResponseDto[];
}
