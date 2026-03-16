ALTER TABLE "orders"
ADD COLUMN "checkoutRequestKey" TEXT;

CREATE UNIQUE INDEX "orders_checkoutRequestKey_key"
ON "orders"("checkoutRequestKey");

CREATE INDEX "orders_customerId_checkoutRequestKey_idx"
ON "orders"("customerId", "checkoutRequestKey");
