import { Module } from '@nestjs/common';

import { PurchasesController } from './api/purchases.controller';
import { PurchasesService } from './application/purchases.service';
import { PurchasesRepository } from './infrastructure/purchases.repository';

@Module({
  controllers: [PurchasesController],
  providers: [PurchasesService, PurchasesRepository],
})
export class PurchasesModule {}
