ALTER TABLE "users"
  ADD COLUMN "cpf" TEXT,
  ADD COLUMN "bio" TEXT,
  ADD COLUMN "culturalHistory" TEXT,
  ADD COLUMN "techniques" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "materials" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "address" JSONB;

CREATE UNIQUE INDEX "users_cpf_key" ON "users"("cpf");

ALTER TABLE "orders"
  ADD COLUMN "shippingAddress" JSONB,
  ADD COLUMN "paymentMethod" TEXT,
  ADD COLUMN "idempotencyKey" TEXT;

CREATE UNIQUE INDEX "orders_idempotencyKey_key" ON "orders"("idempotencyKey");
