import { Module } from '@nestjs/common';

import { SalesController } from './api/sales.controller';
import { SalesService } from './application/sales.service';
import { SalesRepository } from './infrastructure/sales.repository';

@Module({
  controllers: [SalesController],
  providers: [SalesService, SalesRepository],
})
export class SalesModule {}
