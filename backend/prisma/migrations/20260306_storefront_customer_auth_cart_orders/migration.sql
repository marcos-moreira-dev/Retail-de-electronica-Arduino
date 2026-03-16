-- CreateEnum
CREATE TYPE "CustomerAuthProvider" AS ENUM ('GOOGLE');

-- AlterEnum
ALTER TYPE "OrderChannel" ADD VALUE IF NOT EXISTS 'WEB';

-- AlterTable
ALTER TABLE "orders"
ADD COLUMN "publicCode" TEXT,
ADD COLUMN "checkoutPlacedAt" TIMESTAMP(3);

ALTER TABLE "shipping"
ADD COLUMN "contactEmail" TEXT,
ADD COLUMN "estimatedDeliveryLabel" TEXT,
ADD COLUMN "estimatedMinHours" INTEGER,
ADD COLUMN "estimatedMaxHours" INTEGER;

-- CreateTable
CREATE TABLE "customer_accounts" (
    "id" SERIAL NOT NULL,
    "customerId" INTEGER NOT NULL,
    "provider" "CustomerAuthProvider" NOT NULL DEFAULT 'GOOGLE',
    "providerSubject" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "avatarUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shopping_carts" (
    "id" SERIAL NOT NULL,
    "customerAccountId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shopping_carts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shopping_cart_items" (
    "id" SERIAL NOT NULL,
    "cartId" INTEGER NOT NULL,
    "skuId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPriceSnapshot" DECIMAL(12,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shopping_cart_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "orders_publicCode_key" ON "orders"("publicCode");

CREATE INDEX "orders_channel_createdAt_idx" ON "orders"("channel", "createdAt");

CREATE UNIQUE INDEX "customer_accounts_customerId_key" ON "customer_accounts"("customerId");
CREATE UNIQUE INDEX "customer_accounts_providerSubject_key" ON "customer_accounts"("providerSubject");
CREATE UNIQUE INDEX "customer_accounts_email_key" ON "customer_accounts"("email");
CREATE INDEX "customer_accounts_email_idx" ON "customer_accounts"("email");

CREATE UNIQUE INDEX "shopping_carts_customerAccountId_key" ON "shopping_carts"("customerAccountId");
CREATE UNIQUE INDEX "shopping_cart_items_cartId_skuId_key" ON "shopping_cart_items"("cartId", "skuId");
CREATE INDEX "shopping_cart_items_skuId_idx" ON "shopping_cart_items"("skuId");

-- AddForeignKey
ALTER TABLE "customer_accounts"
ADD CONSTRAINT "customer_accounts_customerId_fkey"
FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "shopping_carts"
ADD CONSTRAINT "shopping_carts_customerAccountId_fkey"
FOREIGN KEY ("customerAccountId") REFERENCES "customer_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "shopping_cart_items"
ADD CONSTRAINT "shopping_cart_items_cartId_fkey"
FOREIGN KEY ("cartId") REFERENCES "shopping_carts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shopping_cart_items"
ADD CONSTRAINT "shopping_cart_items_skuId_fkey"
FOREIGN KEY ("skuId") REFERENCES "skus"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
