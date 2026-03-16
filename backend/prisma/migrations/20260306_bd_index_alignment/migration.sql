-- Reporting indexes aligned with the transactional schema available at this stage.
-- Publication indexes live in 20260306_catalog_publication_storefront once
-- the published columns are introduced on categories, products and skus.

CREATE INDEX "orders_channel_status_createdAt_idx"
ON "orders"("channel", "status", "createdAt");

CREATE INDEX "sales_status_closedAt_idx"
ON "sales"("status", "closedAt");
