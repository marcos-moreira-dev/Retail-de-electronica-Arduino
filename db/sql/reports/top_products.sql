-- Reporte: top productos por unidades y dinero.
-- Criterio: solo ventas "CERRADA".

SELECT
  pr.id AS "productId",
  pr.name AS "productName",
  sk.id AS "skuId",
  sk."skuCode" AS "skuCode",
  SUM(si."quantity") AS "unitsSold",
  ROUND(
    SUM((si."quantity" * si."unitPrice") - si."discount")::numeric,
    2
  ) AS "moneySold"
FROM "sale_items" si
JOIN "sales" s ON s.id = si."saleId"
JOIN "skus" sk ON sk.id = si."skuId"
JOIN "products" pr ON pr.id = sk."productId"
WHERE s."status" = 'CERRADA'
GROUP BY pr.id, pr.name, sk.id, sk."skuCode"
ORDER BY "unitsSold" DESC, "moneySold" DESC
LIMIT 50;
