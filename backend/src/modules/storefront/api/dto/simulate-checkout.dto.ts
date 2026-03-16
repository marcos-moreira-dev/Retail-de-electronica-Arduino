import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ShippingType } from '@prisma/client';

export class SimulateCheckoutItemDto {
  @IsInt()
  skuId: number;

  @IsInt()
  @Min(1)
  quantity: number;
}

export class SimulateCheckoutDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  customerName: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(120)
  customerEmail?: string;

  @IsString()
  @MinLength(7)
  @MaxLength(30)
  contactPhone: string;

  @IsOptional()
  @IsEnum(ShippingType)
  shippingType?: ShippingType;

  @ValidateIf(
    (dto: SimulateCheckoutDto) =>
      (dto.shippingType ?? ShippingType.ENVIO) === ShippingType.ENVIO,
  )
  @IsString()
  @MinLength(8)
  @MaxLength(255)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SimulateCheckoutItemDto)
  items: SimulateCheckoutItemDto[];
}
