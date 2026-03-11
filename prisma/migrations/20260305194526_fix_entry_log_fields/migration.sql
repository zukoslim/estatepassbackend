/*
  Warnings:

  - The values [EXPIRED] on the enum `PassStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
ALTER TYPE "EntryStatus" ADD VALUE 'EXITED';

-- AlterEnum
BEGIN;
CREATE TYPE "PassStatus_new" AS ENUM ('ACTIVE', 'USED', 'REVOKED');
ALTER TABLE "public"."visitor_passes" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "visitor_passes" ALTER COLUMN "status" TYPE "PassStatus_new" USING ("status"::text::"PassStatus_new");
ALTER TYPE "PassStatus" RENAME TO "PassStatus_old";
ALTER TYPE "PassStatus_new" RENAME TO "PassStatus";
DROP TYPE "public"."PassStatus_old";
ALTER TABLE "visitor_passes" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
COMMIT;

-- AlterTable
ALTER TABLE "entry_logs" ADD COLUMN     "entryTime" TIMESTAMP(3),
ADD COLUMN     "exitTime" TIMESTAMP(3),
ADD COLUMN     "isExited" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "residentId" TEXT;
