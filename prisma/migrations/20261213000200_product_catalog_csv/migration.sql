-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "nameBn" TEXT,
ADD COLUMN     "sku" TEXT,
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "PropertyCategory" ADD COLUMN     "isPublished" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "nameBn" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Property_sku_key" ON "Property"("sku");
