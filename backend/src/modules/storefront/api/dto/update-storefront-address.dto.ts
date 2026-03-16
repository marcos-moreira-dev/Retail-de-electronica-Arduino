import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateStorefrontAddressDto {
  @ApiPropertyOptional({ example: 'Casa' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  label?: string;

  @ApiPropertyOptional({ example: 'Marcos Moreira' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  recipientName?: string;

  @ApiPropertyOptional({ example: '0999999999', nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(7)
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional({
    example: 'Guayaquil, Alborada etapa 3, mz 12 solar 4',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(255)
  address?: string;

  @ApiPropertyOptional({ example: 'Casa esquinera junto al parque', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reference?: string;
}
