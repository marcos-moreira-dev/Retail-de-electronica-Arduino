-- Reporte: pedidos pendientes por canal.
-- Criterio operativo V1: estados CONFIRMADO, EMPACADO y ENVIADO.

SELECT
  o.id AS "orderId",
  o."channel" AS "channel",
  o."status" AS "status",
  o."createdAt" AS "createdAt",
  o."updatedAt" AS "updatedAt",
  o."confirmedAt" AS "confirmedAt",
  o."packedAt" AS "packedAt",
  o."shippedAt" AS "shippedAt",
  o."deliveredAt" AS "deliveredAt",
  o."cancelledAt" AS "cancelledAt",
  c.id AS "customerId",
  c."fullName" AS "customerFullName",
  c."phone" AS "customerPhone",
  s.id AS "shippingId",
  s."type" AS "shippingType",
  s."status" AS "shippingStatus",
  s."address" AS "shippingAddress",
  s."reference" AS "shippingReference",
  s."contact" AS "shippingContact"
FROM "orders" o
LEFT JOIN "customers" c ON c.id = o."customerId"
LEFT JOIN "shipping" s ON s."orderId" = o.id
WHERE o."channel" = 'WHATSAPP'
  AND o."status" IN ('CONFIRMADO', 'EMPACADO', 'ENVIADO')
ORDER BY o."createdAt" DESC;
