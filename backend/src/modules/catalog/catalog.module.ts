import { Module } from '@nestjs/common';

import { CategoriesController } from './api/categories.controller';
import { ProductsController } from './api/products.controller';
import { SkusController } from './api/skus.controller';
import { CategoriesService } from './application/categories.service';
import { ProductsService } from './application/products.service';
import { SkusService } from './application/skus.service';
import { CategoriesRepository } from './infrastructure/categories.repository';
import { ProductsRepository } from './infrastructure/products.repository';
import { SkusRepository } from './infrastructure/skus.repository';

@Module({
  controllers: [CategoriesController, ProductsController, SkusController],
  providers: [
    CategoriesService,
    ProductsService,
    SkusService,
    CategoriesRepository,
    ProductsRepository,
    SkusRepository,
  ],
})
export class CatalogModule {}
