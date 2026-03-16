-- Reporte: clientes top por dinero gastado.
-- Criterio: solo ventas "CERRADA" con cliente asociado.

WITH customer_sales AS (
  SELECT
    s.id,
    s."customerId",
    SUM((si."quantity" * si."unitPrice") - si."discount") AS "itemsTotal"
  FROM "sales" s
  JOIN "sale_items" si ON si."saleId" = s.id
  WHERE s."status" = 'CERRADA'
    AND s."customerId" IS NOT NULL
  GROUP BY s.id, s."customerId"
)
SELECT
  c.id AS "customerId",
  c."fullName" AS "fullName",
  c."phone" AS "phone",
  COUNT(cs.id) AS "totalSales",
  ROUND(SUM(cs."itemsTotal")::numeric, 2) AS "moneySpent"
FROM customer_sales cs
JOIN "customers" c ON c.id = cs."customerId"
GROUP BY c.id, c."fullName", c."phone"
ORDER BY "moneySpent" DESC, "totalSales" DESC
LIMIT 50;
