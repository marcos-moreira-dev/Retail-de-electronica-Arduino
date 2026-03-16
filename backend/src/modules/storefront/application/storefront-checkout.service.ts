import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ShippingType } from '@prisma/client';
import { buildStockMap } from '../../shared/application/stock-balance.util';
import {
  SimulateCheckoutDto,
  SimulateCheckoutItemDto,
} from '../api/dto/simulate-checkout.dto';
import {
  CheckoutLine,
  CheckoutSimulation,
} from './storefront-checkout.types';
import { StorefrontCheckoutRepository } from '../infrastructure/storefront-checkout.repository';
import {
  StorefrontSimulationDocument,
  StorefrontSimulationStore,
} from '../infrastructure/storefront-simulation.store';
import { StorefrontSimulationRenderer } from '../infrastructure/storefront-simulation-renderer';
import { estimateStorefrontDelivery } from './storefront-delivery-estimate.util';

@Injectable()
/**
 * Orquesta la simulacion del checkout web antes de crear una orden definitiva. Aqui se concentran
 * reglas que el comprador no deberia poder "forzar" desde el frontend: SKUs publicados, stock
 * disponible descontando reservas, direccion segun tipo de envio y generacion del documento no
 * fiscal descargable.
 */
export class StorefrontCheckoutService {
  constructor(
    private readonly storefrontCheckoutRepository: StorefrontCheckoutRepository,
    private readonly storefrontSimulationStore: StorefrontSimulationStore,
    private readonly storefrontSimulationRenderer: StorefrontSimulationRenderer,
  ) {}

  /**
   * Genera una simulacion coherente del checkout y la persiste en memoria como HTML/PDF temporal.
   * La simulacion existe para revisar totales, elegibilidad y datos de entrega antes de confirmar
   * la orden real, manteniendo separado el acto de cotizar del acto de comprar.
   */
  async simulateCheckout(dto: SimulateCheckoutDto): Promise<CheckoutSimulation> {
    const shippingType = dto.shippingType ?? ShippingType.ENVIO;
    const address =
      shippingType === ShippingType.ENVIO ? dto.address?.trim() || null : null;
    const reference = dto.reference?.trim() || null;

    const uniqueSkuIds = [...new Set(dto.items.map((item) => item.skuId))];
    const skus =
      await this.storefrontCheckoutRepository.findPublishedSkusByIds(uniqueSkuIds);

    if (skus.length !== uniqueSkuIds.length) {
      const foundIds = new Set(skus.map((sku) => sku.id));
      const missingId = uniqueSkuIds.find((skuId) => !foundIds.has(skuId));
      throw new NotFoundException(
        `Published SKU not found for storefront checkout: ${missingId}`,
      );
    }

    const skuMap = new Map(skus.map((sku) => [sku.id, sku]));
    const [stockGroups, reservedGroups] =
      uniqueSkuIds.length > 0
        ? await Promise.all([
            this.storefrontCheckoutRepository.groupStockBySkuIds(uniqueSkuIds),
            this.storefrontCheckoutRepository.groupReservedQuantitiesBySkuIds(
              uniqueSkuIds,
            ),
          ])
        : [[], []];
    const stockMap = buildStockMap(
      stockGroups.map((group) => ({
        skuId: group.skuId,
        type: group.type,
        quantity: group._sum.quantity ?? 0,
      })),
    );
    const reservedMap = new Map(
      reservedGroups.map((group) => [group.skuId, group._sum.quantity ?? 0]),
    );
    const availableStockMap = new Map(
      uniqueSkuIds.map((skuId) => [
        skuId,
        (stockMap.get(skuId) ?? 0) - (reservedMap.get(skuId) ?? 0),
      ]),
    );

    const items = dto.items.map((item) =>
      this.buildCheckoutLine(item, skuMap, availableStockMap),
    );

    const subtotalValue = items.reduce(
      (sum, item) => sum + Number(item.subtotal),
      0,
    );
    const shippingCostValue = 0;
    const totalValue = subtotalValue + shippingCostValue;
    const estimatedDelivery = estimateStorefrontDelivery(shippingType, address);
    const simulationId = this.createSimulationId();
    const generatedAt = new Date().toISOString();
    const downloadUrl = `/api/v1/storefront/checkout/simulations/${simulationId}/download`;
    const pdfDownloadUrl = `/api/v1/storefront/checkout/simulations/${simulationId}/download.pdf`;

    const simulation: CheckoutSimulation = {
      simulationId,
      generatedAt,
      documentType: 'ORDEN_SIMULADA',
      legalDisclaimer:
        'Documento simulado para cotizacion. No constituye factura fiscal ni pago confirmado.',
      customer: {
        name: dto.customerName.trim(),
        email: dto.customerEmail?.trim() || null,
        phone: dto.contactPhone.trim(),
      },
      shipping: {
        type: shippingType,
        address,
        reference,
        estimatedDelivery,
      },
      items,
      totals: {
        subtotal: subtotalValue.toFixed(2),
        shippingCost: shippingCostValue.toFixed(2),
        total: totalValue.toFixed(2),
      },
      downloadUrl,
      pdfDownloadUrl,
    };

    const notes = dto.notes?.trim() || null;
    const htmlContent = this.storefrontSimulationRenderer.renderHtml(
      simulation,
      notes,
    );
    const pdfContent = await this.storefrontSimulationRenderer.renderPdf(
      simulation,
      notes,
    );

    this.storefrontSimulationStore.save({
      id: simulation.simulationId,
      format: 'html',
      fileName: `orden-simulada-${simulation.simulationId}.html`,
      contentType: 'text/html; charset=utf-8',
      content: htmlContent,
    });
    this.storefrontSimulationStore.save({
      id: simulation.simulationId,
      format: 'pdf',
      fileName: `orden-simulada-${simulation.simulationId}.pdf`,
      contentType: 'application/pdf',
      content: pdfContent,
    });

    return simulation;
  }

  getSimulationDownload(
    simulationId: string,
    format: 'html' | 'pdf' = 'html',
  ): StorefrontSimulationDocument {
    const simulation = this.storefrontSimulationStore.findById(
      simulationId,
      format,
    );
    if (!simulation) {
      throw new NotFoundException(
        `Storefront checkout simulation not found: ${simulationId}`,
      );
    }

    return simulation;
  }

  /**
   * Convierte cada item pedido en una linea segura para el documento de simulacion. Valida precio
   * publico y stock disponible porque el storefront no debe asumir que un SKU sigue elegible solo
   * porque el navegador lo vio minutos antes.
   */
  private buildCheckoutLine(
    item: SimulateCheckoutItemDto,
    skuMap: Map<
      number,
      {
        id: number;
        skuCode: string;
        referencePrice: Prisma.Decimal | null;
        product: { name: string };
      }
    >,
    availableStockMap: Map<number, number>,
  ): CheckoutLine {
    const sku = skuMap.get(item.skuId);
    if (!sku) {
      throw new NotFoundException(`SKU not found in checkout: ${item.skuId}`);
    }

    if (sku.referencePrice === null) {
      throw new BadRequestException(
        `SKU ${sku.skuCode} does not have a public reference price`,
      );
    }

    const availableStock = availableStockMap.get(item.skuId) ?? 0;
    if (availableStock < item.quantity) {
      throw new BadRequestException(
        `Insufficient stock for storefront checkout skuId=${item.skuId}`,
      );
    }

    const unitPrice = Number(sku.referencePrice);
    const subtotal = unitPrice * item.quantity;

    return {
      skuId: sku.id,
      skuCode: sku.skuCode,
      productName: sku.product.name,
      quantity: item.quantity,
      unitPrice: unitPrice.toFixed(2),
      subtotal: subtotal.toFixed(2),
    };
  }

  private createSimulationId() {
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `SIM-${stamp}-${suffix}`;
  }
}
