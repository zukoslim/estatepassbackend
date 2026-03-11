-- AlterTable
ALTER TABLE "emergency_passcodes" ADD COLUMN     "assignedLabel" TEXT NOT NULL DEFAULT 'Visitor',
ADD COLUMN     "lastAction" TEXT,
ADD COLUMN     "lastActionAt" TIMESTAMP(3),
ADD COLUMN     "useCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "emergency_passcode_logs" (
    "id" TEXT NOT NULL,
    "passcodeId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "guardId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "durationMins" INTEGER,

    CONSTRAINT "emergency_passcode_logs_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "emergency_passcode_logs" ADD CONSTRAINT "emergency_passcode_logs_passcodeId_fkey" FOREIGN KEY ("passcodeId") REFERENCES "emergency_passcodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emergency_passcode_logs" ADD CONSTRAINT "emergency_passcode_logs_guardId_fkey" FOREIGN KEY ("guardId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
