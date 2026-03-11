/*
  Warnings:

  - You are about to drop the column `validFrom` on the `visitor_passes` table. All the data in the column will be lost.
  - You are about to drop the column `validUntil` on the `visitor_passes` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "visitor_passes" DROP COLUMN "validFrom",
DROP COLUMN "validUntil",
ADD COLUMN     "expectedTime" TIMESTAMP(3);
