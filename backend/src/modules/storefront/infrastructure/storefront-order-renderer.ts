import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';

type RenderableStorefrontOrder = {
  publicCode: string;
  generatedAt: string;
  customer: {
    name: string;
    email: string | null;
    phone: string | null;
  };
  shipping: {
    type: string;
    address: string | null;
    reference: string | null;
    estimatedDeliveryLabel: string;
  };
  items: Array<{
    skuCode: string;
    productName: string;
    quantity: number;
    unitPrice: string | null;
    subtotal: string | null;
  }>;
  totals: {
    subtotal: string;
    shippingCost: string;
    total: string;
  };
  notes: string | null;
};

@Injectable()
export class StorefrontOrderRenderer {
  renderHtml(order: RenderableStorefrontOrder): Buffer {
    const rows = order.items
      .map(
        (item) => `
          <tr>
            <td>${this.escapeHtml(item.skuCode)}</td>
            <td>${this.escapeHtml(item.productName)}</td>
            <td>${item.quantity}</td>
            <td>$${this.escapeHtml(item.unitPrice || '0.00')}</td>
            <td>$${this.escapeHtml(item.subtotal || '0.00')}</td>
          </tr>`,
      )
      .join('');

    return Buffer.from(
      `<!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Orden web ${this.escapeHtml(order.publicCode)}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #111827; }
          h1, h2 { margin-bottom: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; }
          th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
          .box { border: 1px solid #d1d5db; padding: 12px; border-radius: 8px; }
        </style>
      </head>
      <body>
        <h1>Orden web ${this.escapeHtml(order.publicCode)}</h1>
        <p>Generada: ${this.escapeHtml(order.generatedAt)}</p>
        <p>Documento no fiscal para seguimiento del checkout web.</p>
        <div class="grid">
          <section class="box">
            <h2>Cliente</h2>
            <p>Nombre: ${this.escapeHtml(order.customer.name)}</p>
            <p>Email: ${this.escapeHtml(order.customer.email || 'No especificado')}</p>
            <p>Telefono: ${this.escapeHtml(order.customer.phone || 'No especificado')}</p>
          </section>
          <section class="box">
            <h2>Entrega</h2>
            <p>Tipo: ${this.escapeHtml(order.shipping.type)}</p>
            <p>Direccion: ${this.escapeHtml(order.shipping.address || 'Retiro en tienda')}</p>
            <p>Referencia: ${this.escapeHtml(order.shipping.reference || 'No especificada')}</p>
            <p>ETA: ${this.escapeHtml(order.shipping.estimatedDeliveryLabel)}</p>
          </section>
        </div>
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Producto</th>
              <th>Cantidad</th>
              <th>Precio</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <section class="box" style="margin-top:16px;">
          <h2>Totales</h2>
          <p>Subtotal: $${order.totals.subtotal}</p>
          <p>Envio estimado: $${order.totals.shippingCost}</p>
          <p>Total referencial: $${order.totals.total}</p>
        </section>
        ${
          order.notes
            ? `<section class="box" style="margin-top:16px;"><h2>Notas</h2><p>${this.escapeHtml(order.notes)}</p></section>`
            : ''
        }
      </body>
      </html>`,
      'utf-8',
    );
  }

  async renderPdf(order: RenderableStorefrontOrder): Promise<Buffer> {
    const document = new PDFDocument({
      size: 'A4',
      margin: 50,
      info: {
        Title: `Orden web ${order.publicCode}`,
        Subject: 'Orden web no fiscal',
      },
    });

    const chunks: Buffer[] = [];
    return new Promise((resolve, reject) => {
      document.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      document.on('end', () => resolve(Buffer.concat(chunks)));
      document.on('error', reject);

      document.fontSize(20).text('Orden web', { continued: true }).text(` ${order.publicCode}`);
      document.moveDown(0.5);
      document.fontSize(10).text(`Generada: ${order.generatedAt}`);
      document.text('Documento no fiscal para seguimiento del checkout web.');
      document.moveDown();

      document.fontSize(14).text('Cliente');
      document.fontSize(10).text(`Nombre: ${order.customer.name}`);
      document.text(`Email: ${order.customer.email || 'No especificado'}`);
      document.text(`Telefono: ${order.customer.phone || 'No especificado'}`);
      document.moveDown();

      document.fontSize(14).text('Entrega');
      document.fontSize(10).text(`Tipo: ${order.shipping.type}`);
      document.text(`Direccion: ${order.shipping.address || 'Retiro en tienda'}`);
      document.text(`Referencia: ${order.shipping.reference || 'No especificada'}`);
      document.text(`ETA: ${order.shipping.estimatedDeliveryLabel}`);
      document.moveDown();

      document.fontSize(14).text('Items');
      document.moveDown(0.5);
      order.items.forEach((item) => {
        document
          .fontSize(10)
          .text(
            `${item.quantity} x ${item.productName} (${item.skuCode}) - $${item.unitPrice || '0.00'} - $${item.subtotal || '0.00'}`,
          );
      });
      document.moveDown();

      document.fontSize(14).text('Totales');
      document.fontSize(10).text(`Subtotal: $${order.totals.subtotal}`);
      document.text(`Envio estimado: $${order.totals.shippingCost}`);
      document.text(`Total referencial: $${order.totals.total}`);

      if (order.notes) {
        document.moveDown();
        document.fontSize(14).text('Notas');
        document.fontSize(10).text(order.notes);
      }

      document.end();
    });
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
