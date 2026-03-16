import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SupplierResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Importadora Electronica' })
  name: string;

  @ApiPropertyOptional({ example: '0991234567', nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ example: 'compras@importadora.com', nullable: true })
  email: string | null;

  @ApiPropertyOptional({ example: 'Guayaquil, Sauces', nullable: true })
  address: string | null;

  @ApiProperty({ example: true })
  active: boolean;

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
}
