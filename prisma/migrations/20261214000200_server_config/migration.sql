-- CreateTable
CREATE TABLE "ServerConfig" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "authSecret" TEXT,
    "kycEncryptionKey" TEXT,
    "smtpEnabled" BOOLEAN NOT NULL DEFAULT false,
    "smtpHost" TEXT,
    "smtpPort" INTEGER NOT NULL DEFAULT 587,
    "smtpSecure" BOOLEAN NOT NULL DEFAULT false,
    "smtpUser" TEXT,
    "smtpPasswordSealed" BYTEA,
    "smtpFromEmail" TEXT,
    "smtpFromName" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServerConfig_pkey" PRIMARY KEY ("id")
);
