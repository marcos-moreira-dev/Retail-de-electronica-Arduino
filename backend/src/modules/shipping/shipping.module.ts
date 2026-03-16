import { Module } from '@nestjs/common';

import { ShippingController } from './api/shipping.controller';
import { ShippingService } from './application/shipping.service';
import { ShippingRepository } from './infrastructure/shipping.repository';

@Module({
  controllers: [ShippingController],
  providers: [ShippingService, ShippingRepository],
})
export class ShippingModule {}
