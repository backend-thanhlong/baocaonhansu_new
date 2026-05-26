-- CreateEnum
CREATE TYPE "ReportDraftType" AS ENUM ('PERSONNEL_CREATE', 'PERSONNEL_RESIGNATION', 'PERSONNEL_CERT_UPDATE', 'FACILITY_CLOSURE');

-- CreateEnum
CREATE TYPE "ReportDraftStatus" AS ENUM ('DRAFT', 'SUBMITTED');

-- CreateTable
CREATE TABLE "ReportDraft" (
    "id" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "createdBy" TEXT NOT NULL,
    "type" "ReportDraftType" NOT NULL,
    "status" "ReportDraftStatus" NOT NULL DEFAULT 'DRAFT',
    "payload" JSONB NOT NULL,
    "attachments" JSONB,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReportDraft_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ReportDraft_facilityId_status_type_idx" ON "ReportDraft"("facilityId", "status", "type");

-- CreateIndex
CREATE INDEX "ReportDraft_status_updatedAt_idx" ON "ReportDraft"("status", "updatedAt");

-- AddForeignKey
ALTER TABLE "ReportDraft" ADD CONSTRAINT "ReportDraft_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE CASCADE ON UPDATE CASCADE;
