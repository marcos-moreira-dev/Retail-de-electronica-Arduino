-- Reporte: stock bajo usando "skus"."minStock".
-- Nota: "inventory_movements"."quantity" no es signed; el signo depende de "type".

WITH stock AS (
  SELECT
    "skuId",
    COALESCE(
      SUM(
        CASE
          WHEN "type" IN ('ENTRADA', 'DEVOLUCION') THEN "quantity"
          WHEN "type" = 'SALIDA' THEN -"quantity"
          WHEN "type" = 'AJUSTE' THEN "quantity"
          ELSE 0
        END
      ),
      0
    ) AS "currentStock"
  FROM "inventory_movements"
  GROUP BY "skuId"
)
SELECT
  sk.id AS "skuId",
  sk."skuCode" AS "skuCode",
  pr.id AS "productId",
  pr.name AS "productName",
  COALESCE(st."currentStock", 0) AS "currentStock",
  sk."minStock" AS "minStock"
FROM "skus" sk
JOIN "products" pr ON pr.id = sk."productId"
LEFT JOIN stock st ON st."skuId" = sk.id
WHERE sk."active" = true
  AND COALESCE(st."currentStock", 0) <= sk."minStock"
ORDER BY "currentStock" ASC, sk."skuCode" ASC;
