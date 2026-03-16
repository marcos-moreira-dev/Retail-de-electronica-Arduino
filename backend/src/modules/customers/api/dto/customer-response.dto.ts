import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CustomerResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Juan Perez' })
  fullName: string;

  @ApiPropertyOptional({ example: '0991234567', nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ example: 'juan@example.com', nullable: true })
  email: string | null;

  @ApiPropertyOptional({ example: '1712345678', nullable: true })
  cedulaRuc: string | null;

  @ApiPropertyOptional({ example: 'Quito, La Magdalena', nullable: true })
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
