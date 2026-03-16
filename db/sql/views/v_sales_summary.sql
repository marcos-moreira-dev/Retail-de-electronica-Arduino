-- View: resumen financiero por venta cerrada o abierta.
-- Balance = itemsTotal - paidTotal.

CREATE OR REPLACE VIEW "v_sales_summary" AS
WITH item_totals AS (
  SELECT
    "saleId",
    SUM(("quantity" * "unitPrice") - "discount") AS "itemsTotal"
  FROM "sale_items"
  GROUP BY "saleId"
),
payment_totals AS (
  SELECT
    "saleId",
    SUM("amount") AS "paidTotal"
  FROM "payments"
  GROUP BY "saleId"
)
SELECT
  s.id AS "saleId",
  s."createdAt" AS "createdAt",
  s."closedAt" AS "closedAt",
  s."status" AS "status",
  COALESCE(it."itemsTotal", 0) AS "itemsTotal",
  COALESCE(pt."paidTotal", 0) AS "paidTotal",
  COALESCE(it."itemsTotal", 0) - COALESCE(pt."paidTotal", 0) AS "balance"
FROM "sales" s
LEFT JOIN item_totals it ON it."saleId" = s.id
LEFT JOIN payment_totals pt ON pt."saleId" = s.id;
