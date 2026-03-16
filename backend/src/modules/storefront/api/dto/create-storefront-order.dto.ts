import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ShippingType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateStorefrontOrderDto {
  @ApiPropertyOptional({
    example: '0999999999',
    nullable: true,
    description: 'Opcional si el comprador ya tiene telefono guardado en su perfil.',
  })
  @IsOptional()
  @IsString()
  @MinLength(7)
  @MaxLength(30)
  contactPhone?: string;

  @ApiProperty({ enum: ShippingType, example: ShippingType.ENVIO })
  @IsEnum(ShippingType)
  shippingType: ShippingType;

  @ApiPropertyOptional({
    example: 1,
    nullable: true,
    description:
      'Direccion guardada del comprador. Si se envia, el checkout puede reutilizar address, reference y phone de esa libreta.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  addressId?: number;

  @ApiPropertyOptional({ example: 'Guayaquil, Alborada etapa 3', nullable: true })
  @IsOptional()
  @ValidateIf((dto: CreateStorefrontOrderDto) => dto.shippingType === ShippingType.ENVIO)
  @IsString()
  @MinLength(8)
  @MaxLength(255)
  address?: string;

  @ApiPropertyOptional({ example: 'Casa esquinera', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reference?: string;

  @ApiPropertyOptional({ example: 'Entregar en horario de oficina', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
