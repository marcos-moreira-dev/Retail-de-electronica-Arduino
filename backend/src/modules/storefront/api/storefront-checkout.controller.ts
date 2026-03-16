import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { Response } from 'express';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { SimulateCheckoutDto } from './dto/simulate-checkout.dto';
import { StorefrontCheckoutService } from '../application/storefront-checkout.service';
import { CheckoutSimulationResponseDto } from './dto/storefront-response.dto';

@ApiTags('Storefront')
@Controller('storefront/checkout')
export class StorefrontCheckoutController {
  constructor(
    private readonly storefrontCheckoutService: StorefrontCheckoutService,
  ) {}

  @Post('simulate')
  @ApiOperation({ summary: 'Simular checkout publico sin pago real' })
  @ApiEnvelopeResponse(CheckoutSimulationResponseDto, {
    description: 'Orden simulada con totales y enlaces de descarga',
    status: 'created',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async simulate(@Body() dto: SimulateCheckoutDto) {
    return this.storefrontCheckoutService.simulateCheckout(dto);
  }

  @Get('simulations/:id/download')
  @ApiOperation({ summary: 'Descargar orden simulada en HTML' })
  @ApiProduces('text/html')
  @ApiOkResponse({
    description: 'Documento HTML descargable',
    schema: {
      type: 'string',
      format: 'binary',
    },
  })
  @ApiErrorResponses({ notFound: true })
  async download(@Param('id') id: string, @Res() res: Response) {
    return this.sendDocument(
      res,
      this.storefrontCheckoutService.getSimulationDownload(id, 'html'),
    );
  }

  @Get('simulations/:id/download.pdf')
  @ApiOperation({ summary: 'Descargar orden simulada en PDF' })
  @ApiProduces('application/pdf')
  @ApiOkResponse({
    description: 'PDF descargable de la orden simulada',
    schema: {
      type: 'string',
      format: 'binary',
    },
  })
  @ApiErrorResponses({ notFound: true })
  async downloadPdf(@Param('id') id: string, @Res() res: Response) {
    return this.sendDocument(
      res,
      this.storefrontCheckoutService.getSimulationDownload(id, 'pdf'),
    );
  }

  private sendDocument(
    res: Response,
    document: {
      fileName: string;
      contentType: string;
      content: Buffer;
    },
  ) {
    res.setHeader('Content-Type', document.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${document.fileName}"`,
    );
    res.status(200).send(document.content);
  }
}
