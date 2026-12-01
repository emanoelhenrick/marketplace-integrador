ALTER TABLE "products"
  ADD COLUMN "region" TEXT,
  ADD COLUMN "story" TEXT;

UPDATE "products" AS product
SET "region" = artisan."region"
FROM "users" AS artisan
WHERE product."artisanId" = artisan."id"
  AND product."region" IS NULL;
