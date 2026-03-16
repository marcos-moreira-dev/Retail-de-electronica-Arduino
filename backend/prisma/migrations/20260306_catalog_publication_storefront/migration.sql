ALTER TABLE "categories"
ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "products"
ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "skus"
ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "categories_active_published_idx"
ON "categories"("active", "published");

CREATE INDEX "products_categoryId_active_published_idx"
ON "products"("categoryId", "active", "published");

CREATE INDEX "skus_productId_active_published_idx"
ON "skus"("productId", "active", "published");
