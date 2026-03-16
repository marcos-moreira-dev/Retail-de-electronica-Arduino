import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ParseIdPipe } from '../../../common/pipes/parse-id.pipe';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { resolveListQueryParams } from '../../../common/utils/list-query';
import { StorefrontService } from '../application/storefront.service';
import { StorefrontProductListQueryDto } from './dto/storefront-product-list-query.dto';
import {
  StorefrontCategorySummaryDto,
  StorefrontProductDetailDto,
  StorefrontProductListItemDto,
} from './dto/storefront-response.dto';

@ApiTags('Storefront')
@Controller('storefront')
export class StorefrontController {
  constructor(private readonly storefrontService: StorefrontService) {}

  @Get('categories')
  @ApiOperation({ summary: 'Listar categorias publicadas del storefront' })
  @ApiEnvelopeResponse(StorefrontCategorySummaryDto, {
    description: 'Categorias visibles para landing y ecommerce',
    isArray: true,
  })
  async listCategories() {
    return this.storefrontService.listCategories();
  }

  @Get('products')
  @ApiQuery({ name: 'q', required: false, description: 'Busqueda simple preferida' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiOperation({ summary: 'Listar productos publicados del storefront' })
  @ApiEnvelopeResponse(StorefrontProductListItemDto, {
    description: 'Catalogo publico paginado',
    paginated: true,
  })
  @ApiErrorResponses({ badRequest: true })
  async listProducts(@Query() query: StorefrontProductListQueryDto) {
    const pagination = resolveListQueryParams(query);

    return this.storefrontService.listProducts({
      search: pagination.search,
      categoryId: query.categoryId,
      page: pagination.page,
      limit: pagination.limit,
    });
  }

  @Get('products/:id')
  @ApiOperation({ summary: 'Obtener detalle publico de un producto' })
  @ApiEnvelopeResponse(StorefrontProductDetailDto, {
    description: 'Detalle publico del producto con SKUs visibles',
  })
  @ApiErrorResponses({ notFound: true })
  async getProductDetail(@Param('id', ParseIdPipe) id: number) {
    return this.storefrontService.getProductDetail(id);
  }
}
