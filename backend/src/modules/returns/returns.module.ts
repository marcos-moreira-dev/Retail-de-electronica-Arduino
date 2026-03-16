import { Module } from '@nestjs/common';

import { ReturnsController } from './api/returns.controller';
import { ReturnsService } from './application/returns.service';
import { ReturnsRepository } from './infrastructure/returns.repository';

@Module({
  controllers: [ReturnsController],
  providers: [ReturnsService, ReturnsRepository],
})
export class ReturnsModule {}
