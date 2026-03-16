import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateStorefrontProfileDto {
  @ApiPropertyOptional({ example: 'Marcos Moreira', nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  fullName?: string;

  @ApiPropertyOptional({ example: '0999999999', nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(7)
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional({
    example: 'Guayaquil, Alborada etapa 3',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(255)
  address?: string;
}
