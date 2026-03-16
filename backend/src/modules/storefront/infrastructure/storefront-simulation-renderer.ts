import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { CheckoutSimulation } from '../application/storefront-checkout.types';

@Injectable()
export class StorefrontSimulationRenderer {
  renderHtml(simulation: CheckoutSimulation, notes: string | null): Buffer {
    const itemsHtml = simulation.items
      .map(
        (item) => `
          <tr>
            <td>${this.escapeHtml(item.skuCode)}</td>
            <td>${this.escapeHtml(item.productName)}</td>
            <td>${item.quantity}</td>
            <td>$${item.unitPrice}</td>
            <td>$${item.subtotal}</td>
          </tr>
        `,
      )
      .join('');

    const content = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>Orden simulada ${this.escapeHtml(simulation.simulationId)}</title>
    <style>
      body { font-family: Arial, sans-serif; margin: 32px; color: #1f2937; }
      h1, h2 { margin-bottom: 8px; }
      p { margin: 4px 0; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; }
      th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; }
      th { background: #f3f4f6; }
      .box { margin-top: 20px; padding: 16px; background: #f9fafb; }
    </style>
  </head>
  <body>
    <h1>Orden simulada ${this.escapeHtml(simulation.simulationId)}</h1>
    <p>Generada: ${this.escapeHtml(simulation.generatedAt)}</p>
    <p>${this.escapeHtml(simulation.legalDisclaimer)}</p>

    <div class="box">
      <h2>Cliente</h2>
      <p>Nombre: ${this.escapeHtml(simulation.customer.name)}</p>
      <p>Telefono: ${this.escapeHtml(simulation.customer.phone)}</p>
      <p>Email: ${this.escapeHtml(simulation.customer.email || 'No especificado')}</p>
    </div>

    <div class="box">
      <h2>Entrega</h2>
      <p>Tipo: ${this.escapeHtml(simulation.shipping.type)}</p>
      <p>Direccion: ${this.escapeHtml(simulation.shipping.address || 'Retiro en tienda')}</p>
      <p>Referencia: ${this.escapeHtml(simulation.shipping.reference || 'No especificada')}</p>
      <p>ETA: ${this.escapeHtml(simulation.shipping.estimatedDelivery.label)}</p>
    </div>

    <table>
      <thead>
        <tr>
          <th>SKU</th>
          <th>Producto</th>
          <th>Cantidad</th>
          <th>Precio unitario</th>
          <th>Subtotal</th>
        </tr>
      </thead>
      <tbody>${itemsHtml}</tbody>
    </table>

    <div class="box">
      <h2>Totales</h2>
      <p>Subtotal: $${simulation.totals.subtotal}</p>
      <p>Envio estimado: $${simulation.totals.shippingCost}</p>
      <p>Total simulado: $${simulation.totals.total}</p>
      <p>Notas: ${this.escapeHtml(notes || 'Sin notas adicionales')}</p>
    </div>
  </body>
</html>`;

    return Buffer.from(content, 'utf-8');
  }

  async renderPdf(
    simulation: CheckoutSimulation,
    notes: string | null,
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const document = new PDFDocument({
        size: 'A4',
        margin: 48,
        info: {
          Title: `Orden simulada ${simulation.simulationId}`,
          Author: 'ElectroMakers GYE',
          Subject: 'Comprobante no fiscal de checkout simulado',
        },
      });

      const chunks: Buffer[] = [];

      document.on('data', (chunk: Buffer) => chunks.push(chunk));
      document.on('end', () => resolve(Buffer.concat(chunks)));

      document.fillColor('#0f172a').fontSize(22).text('ElectroMakers GYE');
      document
        .fontSize(10)
        .fillColor('#475569')
        .text('Orden simulada / comprobante no fiscal');
      document.moveDown(0.5);
      document
        .fontSize(11)
        .fillColor('#111827')
        .text(`Codigo: ${simulation.simulationId}`);
      document.text(`Generada: ${simulation.generatedAt}`);
      document
        .fillColor('#991b1b')
        .fontSize(9)
        .text(simulation.legalDisclaimer, {
          width: 500,
        });

      document.moveDown(1);
      this.writeSectionTitle(document, 'Cliente');
      this.writeLabelValue(document, 'Nombre', simulation.customer.name);
      this.writeLabelValue(document, 'Telefono', simulation.customer.phone);
      this.writeLabelValue(
        document,
        'Email',
        simulation.customer.email || 'No especificado',
      );

      document.moveDown(0.8);
      this.writeSectionTitle(document, 'Entrega');
      this.writeLabelValue(document, 'Tipo', simulation.shipping.type);
      this.writeLabelValue(
        document,
        'Direccion',
        simulation.shipping.address || 'Retiro en tienda',
      );
      this.writeLabelValue(
        document,
        'Referencia',
        simulation.shipping.reference || 'No especificada',
      );
      this.writeLabelValue(
        document,
        'ETA',
        simulation.shipping.estimatedDelivery.label,
      );

      document.moveDown(1);
      this.writeItemsTable(document, simulation);

      document.moveDown(1);
      this.writeSectionTitle(document, 'Totales');
      this.writeLabelValue(document, 'Subtotal', `$${simulation.totals.subtotal}`);
      this.writeLabelValue(
        document,
        'Envio estimado',
        `$${simulation.totals.shippingCost}`,
      );
      this.writeLabelValue(document, 'Total simulado', `$${simulation.totals.total}`);
      this.writeLabelValue(document, 'Notas', notes || 'Sin notas adicionales');

      document.moveDown(1);
      document
        .fontSize(9)
        .fillColor('#475569')
        .text(
          'Este documento sirve para visualizar como funciona la generacion de PDF en Node.js. No reemplaza una factura tributaria ni confirma un pago real.',
          {
            width: 500,
          },
        );

      document.end();
    });
  }

  private writeSectionTitle(document: PDFKit.PDFDocument, title: string) {
    document
      .fontSize(13)
      .fillColor('#0f172a')
      .text(title, { underline: true });
    document.moveDown(0.3);
  }

  private writeLabelValue(
    document: PDFKit.PDFDocument,
    label: string,
    value: string,
  ) {
    document
      .fontSize(10)
      .fillColor('#111827')
      .text(`${label}: ${value}`, { width: 500 });
  }

  private writeItemsTable(
    document: PDFKit.PDFDocument,
    simulation: CheckoutSimulation,
  ) {
    const startX = document.x;
    let currentY = document.y;
    const columns = [110, 200, 60, 70, 70];
    const headers = ['SKU', 'Producto', 'Cant.', 'P. Unit', 'Subtotal'];

    document.fontSize(10).fillColor('#0f172a');
    let x = startX;
    headers.forEach((header, index) => {
      document.text(header, x, currentY, { width: columns[index] });
      x += columns[index];
    });

    currentY += 18;
    document
      .moveTo(startX, currentY - 4)
      .lineTo(startX + columns.reduce((sum, value) => sum + value, 0), currentY - 4)
      .strokeColor('#cbd5e1')
      .stroke();

    simulation.items.forEach((item) => {
      if (currentY > 720) {
        document.addPage();
        currentY = 48;
      }

      x = startX;
      const row = [
        item.skuCode,
        item.productName,
        String(item.quantity),
        `$${item.unitPrice}`,
        `$${item.subtotal}`,
      ];

      row.forEach((value, index) => {
        document
          .fontSize(9)
          .fillColor('#111827')
          .text(value, x, currentY, { width: columns[index] });
        x += columns[index];
      });

      currentY += 18;
    });

    document.y = currentY + 6;
  }

  private escapeHtml(value: string) {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
