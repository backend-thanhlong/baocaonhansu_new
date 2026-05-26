-- CreateEnum
CREATE TYPE "FacilityClosureStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "FacilityClosureReport" (
    "id" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "closureDate" TIMESTAMP(3) NOT NULL,
    "reason" TEXT NOT NULL,
    "documentNumber" TEXT,
    "attachmentUrl" TEXT,
    "status" "FacilityClosureStatus" NOT NULL DEFAULT 'PENDING',
    "reportedBy" TEXT NOT NULL,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FacilityClosureReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FacilityClosureReport_facilityId_status_idx" ON "FacilityClosureReport"("facilityId", "status");

-- CreateIndex
CREATE INDEX "FacilityClosureReport_status_createdAt_idx" ON "FacilityClosureReport"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "FacilityClosureReport" ADD CONSTRAINT "FacilityClosureReport_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE CASCADE ON UPDATE CASCADE;
