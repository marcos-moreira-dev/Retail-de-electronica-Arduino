-- Reporte: ventas diarias cerradas.
-- Fuente operativa: "sales"."closedAt" y totales agregados por venta.

WITH sale_item_totals AS (
  SELECT
    "saleId",
    SUM(("quantity" * "unitPrice") - "discount") AS "itemsTotal"
  FROM "sale_items"
  GROUP BY "saleId"
),
sale_payment_totals AS (
  SELECT
    "saleId",
    SUM("amount") AS "paidTotal"
  FROM "payments"
  GROUP BY "saleId"
),
closed_sales AS (
  SELECT
    s.id,
    COALESCE(s."closedAt", s."createdAt") AS "effectiveClosedAt",
    COALESCE(sit."itemsTotal", 0) AS "itemsTotal",
    COALESCE(spt."paidTotal", 0) AS "paidTotal"
  FROM "sales" s
  LEFT JOIN sale_item_totals sit ON sit."saleId" = s.id
  LEFT JOIN sale_payment_totals spt ON spt."saleId" = s.id
  WHERE s."status" = 'CERRADA'
)
SELECT
  DATE("effectiveClosedAt") AS "day",
  COUNT(*) AS "totalSales",
  ROUND(SUM("itemsTotal")::numeric, 2) AS "itemsTotal",
  ROUND(SUM("paidTotal")::numeric, 2) AS "paidTotal"
FROM closed_sales
GROUP BY DATE("effectiveClosedAt")
ORDER BY "day" DESC;
