ALTER TABLE "orders"
ADD COLUMN "requestKey" TEXT;

ALTER TABLE "returns"
ADD COLUMN "requestKey" TEXT;

ALTER TABLE "inventory_movements"
ADD COLUMN "requestKey" TEXT;

CREATE UNIQUE INDEX "orders_requestKey_key"
ON "orders"("requestKey");

CREATE UNIQUE INDEX "returns_saleId_requestKey_key"
ON "returns"("saleId", "requestKey");

CREATE UNIQUE INDEX "inventory_movements_createdById_requestKey_key"
ON "inventory_movements"("createdById", "requestKey");
