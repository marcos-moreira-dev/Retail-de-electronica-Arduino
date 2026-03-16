import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderChannel } from '@prisma/client';
import { IsArray, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

class CreateOrderItemInputDto {
  @ApiProperty({ example: 1, description: 'ID del SKU' })
  @IsInt()
  skuId: number;

  @ApiProperty({ example: 2, description: 'Cantidad (>= 1)' })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({
    example: 5.5,
    description: 'Precio estimado unitario (opcional)',
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  estimatedPrice?: number;
}

export class CreateOrderDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'ID del cliente (opcional)',
  })
  @IsOptional()
  @IsInt()
  customerId?: number;

  @ApiPropertyOptional({
    enum: OrderChannel,
    example: OrderChannel.WHATSAPP,
    description: 'Canal del pedido (WHATSAPP / MOSTRADOR)',
  })
  @IsOptional()
  @IsEnum(OrderChannel)
  channel?: OrderChannel;

  @ApiPropertyOptional({
    example: 'Pedido por WhatsApp, enviar cotización',
    description: 'Notas del pedido',
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    type: [CreateOrderItemInputDto],
    description: 'Items iniciales del pedido cuando se quiere crear en una sola mutacion',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemInputDto)
  items?: CreateOrderItemInputDto[];
}
