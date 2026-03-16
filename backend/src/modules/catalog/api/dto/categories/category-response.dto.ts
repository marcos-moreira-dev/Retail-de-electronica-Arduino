import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CategoryResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Placas' })
  name: string;

  @ApiPropertyOptional({ example: 'Microcontroladores y placas base', nullable: true })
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
}
