ALTER TABLE "purchases"
ADD COLUMN "requestKey" TEXT;

ALTER TABLE "sales"
ADD COLUMN "requestKey" TEXT;

ALTER TABLE "payments"
ADD COLUMN "requestKey" TEXT;

CREATE UNIQUE INDEX "purchases_createdById_requestKey_key"
ON "purchases"("createdById", "requestKey");

CREATE UNIQUE INDEX "sales_createdById_requestKey_key"
ON "sales"("createdById", "requestKey");

CREATE UNIQUE INDEX "payments_saleId_requestKey_key"
ON "payments"("saleId", "requestKey");
