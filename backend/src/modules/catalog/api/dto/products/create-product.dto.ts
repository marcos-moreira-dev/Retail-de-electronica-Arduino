import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: 1, description: 'ID de la categoria' })
  @IsInt()
  categoryId: number;

  @ApiProperty({ example: 'Sensor ultrasonico HC-SR04' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional({ example: 'Medicion por ultrasonido 2cm-400cm' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional({
    example: false,
    description: 'Visible en storefront publico',
  })
  @IsOptional()
  @IsBoolean()
  published?: boolean;
}
