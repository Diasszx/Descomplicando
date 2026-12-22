-- CreateEnum
CREATE TYPE "BiometricCredentialStatus" AS ENUM ('ACTIVE', 'REVOKED');

-- CreateTable
CREATE TABLE "user_biometric_credentials" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "public_key_spki" TEXT NOT NULL,
    "device_label" VARCHAR(120) NOT NULL,
    "platform" VARCHAR(20) NOT NULL,
    "status" "BiometricCredentialStatus" NOT NULL DEFAULT 'ACTIVE',
    "last_used_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_biometric_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_biometric_challenges" (
    "id" TEXT NOT NULL,
    "credential_id" TEXT NOT NULL,
    "challenge" VARCHAR(128) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_biometric_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_biometric_credentials_user_id_status_idx" ON "user_biometric_credentials"("user_id", "status");

-- CreateIndex
CREATE INDEX "user_biometric_challenges_credential_id_used_at_idx" ON "user_biometric_challenges"("credential_id", "used_at");

-- AddForeignKey
ALTER TABLE "user_biometric_credentials" ADD CONSTRAINT "user_biometric_credentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_biometric_challenges" ADD CONSTRAINT "user_biometric_challenges_credential_id_fkey" FOREIGN KEY ("credential_id") REFERENCES "user_biometric_credentials"("id") ON DELETE CASCADE ON UPDATE CASCADE;
