CREATE TYPE "KycStatus" AS ENUM ('PENDING', 'APPROVED', 'CHANGES_REQUESTED');

CREATE TABLE "KycApplication" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "KycStatus" NOT NULL DEFAULT 'PENDING',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "identity" BYTEA NOT NULL,
    "nidFront" BYTEA NOT NULL,
    "nidFrontMime" TEXT NOT NULL,
    "nidBack" BYTEA NOT NULL,
    "nidBackMime" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "disclosureVersion" TEXT NOT NULL,

    CONSTRAINT "KycApplication_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "KycReview" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "reviewerId" TEXT,
    "decision" "KycStatus" NOT NULL,
    "reason" TEXT,
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KycReview_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "KycApplication_userId_key" ON "KycApplication"("userId");
CREATE INDEX "KycApplication_status_submittedAt_id_idx" ON "KycApplication"("status", "submittedAt", "id");
CREATE UNIQUE INDEX "KycReview_applicationId_revision_key" ON "KycReview"("applicationId", "revision");
CREATE INDEX "KycReview_reviewerId_idx" ON "KycReview"("reviewerId");

ALTER TABLE "KycApplication" ADD CONSTRAINT "KycApplication_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KycReview" ADD CONSTRAINT "KycReview_applicationId_fkey"
    FOREIGN KEY ("applicationId") REFERENCES "KycApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KycReview" ADD CONSTRAINT "KycReview_reviewerId_fkey"
    FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
