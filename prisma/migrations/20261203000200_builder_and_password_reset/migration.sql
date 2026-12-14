ALTER TYPE "PropertyType" ADD VALUE IF NOT EXISTS 'PHYSICAL';
ALTER TYPE "PropertyType" ADD VALUE IF NOT EXISTS 'DIGITAL';

DO $$
BEGIN
  CREATE TYPE "CommerceMode" AS ENUM ('SALE', 'RENT', 'INSTALLMENT', 'PHYSICAL', 'DIGITAL');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "PropertyCategory" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "icon" TEXT,
  "parentId" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PropertyCategory_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Property"
  ADD COLUMN IF NOT EXISTS "categoryId" TEXT,
  ADD COLUMN IF NOT EXISTS "commerceMode" "CommerceMode",
  ADD COLUMN IF NOT EXISTS "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "seoMeta" JSONB,
  ADD COLUMN IF NOT EXISTS "dynamicSpecs" JSONB;

UPDATE "Property" SET "commerceMode" = CASE
  WHEN "status"::TEXT IN ('RENT', 'RENTED') THEN 'RENT'::"CommerceMode"
  ELSE 'SALE'::"CommerceMode"
END
WHERE "commerceMode" IS NULL;

ALTER TABLE "Property"
  ALTER COLUMN "commerceMode" SET DEFAULT 'SALE',
  ALTER COLUMN "commerceMode" SET NOT NULL,
  ALTER COLUMN "tags" SET DEFAULT ARRAY[]::TEXT[];

UPDATE "Property" SET "tags" = ARRAY[]::TEXT[] WHERE "tags" IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "PropertyCategory_slug_key" ON "PropertyCategory"("slug");
CREATE INDEX IF NOT EXISTS "PropertyCategory_parentId_sortOrder_idx" ON "PropertyCategory"("parentId", "sortOrder");

DO $$
BEGIN
  ALTER TABLE "PropertyCategory"
    ADD CONSTRAINT "PropertyCategory_parentId_fkey"
    FOREIGN KEY ("parentId") REFERENCES "PropertyCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "Property"
    ADD CONSTRAINT "Property_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "PropertyCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "passwordResetHash" TEXT,
  ADD COLUMN IF NOT EXISTS "passwordResetExpiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "passwordResetRequestedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "passwordResetAt" TIMESTAMP(3);
CREATE UNIQUE INDEX IF NOT EXISTS "User_passwordResetHash_key" ON "User"("passwordResetHash");
