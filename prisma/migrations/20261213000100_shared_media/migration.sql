BEGIN;
ALTER TABLE "MediaAsset"
  ADD COLUMN "scope" TEXT NOT NULL DEFAULT 'site',
  ADD COLUMN "ownerId" TEXT,
  ADD COLUMN "revision" INTEGER NOT NULL DEFAULT 0,
  ADD CONSTRAINT "MediaAsset_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "MediaAsset_owner_check" CHECK (
    ("scope" IN ('site','legacy') AND "ownerId" IS NULL)
    OR ("scope" = 'member' AND "ownerId" IS NOT NULL)
  );

-- A listing link alone does not prove who uploaded a pre-migration file.
UPDATE "MediaAsset" SET "scope" = 'legacy'
WHERE "url" LIKE '/uploads/member-submissions/%' OR "folder" = 'member-submissions';
CREATE INDEX "MediaAsset_scope_ownerId_createdAt_idx" ON "MediaAsset"("scope","ownerId","createdAt");
CREATE TABLE "MediaContent" (
  "assetId" TEXT PRIMARY KEY REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "bytes" BYTEA NOT NULL,
  "sha256" TEXT NOT NULL
);
ALTER TABLE "PropertyMedia" DROP CONSTRAINT "PropertyMedia_mediaId_fkey",
  ADD CONSTRAINT "PropertyMedia_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;
