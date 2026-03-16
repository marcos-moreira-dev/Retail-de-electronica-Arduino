-- Reporte: resumen por venta.
-- Usa la vista "v_sales_summary" como base financiera.

SELECT
  vs."saleId" AS "saleId",
  vs."createdAt" AS "createdAt",
  vs."closedAt" AS "closedAt",
  vs."status" AS "status",
  c.id AS "customerId",
  c."fullName" AS "customerFullName",
  c."phone" AS "customerPhone",
  c."email" AS "customerEmail",
  c."cedulaRuc" AS "customerCedulaRuc",
  u.id AS "createdById",
  u."name" AS "createdByName",
  u."username" AS "createdByUsername",
  vs."itemsTotal" AS "itemsTotal",
  vs."paidTotal" AS "paidTotal",
  vs."balance" AS "balance"
FROM "v_sales_summary" vs
JOIN "sales" s ON s.id = vs."saleId"
LEFT JOIN "customers" c ON c.id = s."customerId"
JOIN "users" u ON u.id = s."createdById"
ORDER BY COALESCE(vs."closedAt", vs."createdAt") DESC;
