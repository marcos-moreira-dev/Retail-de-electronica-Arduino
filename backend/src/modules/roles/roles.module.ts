import { Module } from '@nestjs/common';

import { RolesController } from './api/roles.controller';
import { RolesService } from './application/roles.service';
import { RolesRepository } from './infrastructure/roles.repository';

@Module({
  controllers: [RolesController],
  providers: [RolesService, RolesRepository],
})
export class RolesModule {}
