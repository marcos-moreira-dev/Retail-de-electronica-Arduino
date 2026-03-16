import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StorefrontCustomerAddressResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiPropertyOptional({ example: 'Casa', nullable: true })
  label: string | null;

  @ApiPropertyOptional({ example: 'Marcos Moreira', nullable: true })
  recipientName: string | null;

  @ApiPropertyOptional({ example: '0999999999', nullable: true })
  phone: string | null;

  @ApiProperty({ example: 'Guayaquil, Alborada etapa 3, mz 12 solar 4' })
  address: string;

  @ApiPropertyOptional({ example: 'Casa esquinera junto al parque', nullable: true })
  reference: string | null;

  @ApiProperty({ example: true })
  preferred: boolean;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiProperty({
    example: '2026-03-06T22:35:00.000Z',
    format: 'date-time',
  })
  updatedAt: string;
}
