-- CreateEnum
CREATE TYPE "SessionRevokeReason" AS ENUM ('ROTATED', 'LOGOUT', 'PASSWORD_CHANGED', 'REUSE_DETECTED', 'USER_REVOKED', 'ACCOUNT_STATUS');

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "familyId" TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
ADD COLUMN     "revokedReason" "SessionRevokeReason";

-- CreateIndex
CREATE INDEX "sessions_familyId_idx" ON "sessions"("familyId");