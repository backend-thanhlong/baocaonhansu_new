-- Baseline for the pre-existing schema before Prisma Migrate was adopted.
-- Existing databases should mark this migration as applied with:
-- npx prisma migrate resolve --applied 20260426000000_initial_baseline

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'FACILITY');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "PersonnelStatus" AS ENUM ('ACTIVE', 'RESIGNED');

-- CreateEnum
CREATE TYPE "FacilityStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'FACILITY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Facility" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "businessType" TEXT NOT NULL,
    "businessAddress" TEXT NOT NULL,
    "businessScope" TEXT NOT NULL,
    "licenseNumber" TEXT NOT NULL,
    "licenseDate" TIMESTAMP(3) NOT NULL,
    "licensePlace" TEXT NOT NULL,
    "managerName" TEXT NOT NULL,
    "managerCertNumber" TEXT NOT NULL,
    "managerCertDate" TIMESTAMP(3) NOT NULL,
    "managerCertPlace" TEXT NOT NULL,
    "status" "FacilityStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Facility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Personnel" (
    "id" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "dateOfBirth" TIMESTAMP(3) NOT NULL,
    "idCardNumber" TEXT NOT NULL,
    "educationLevel" TEXT NOT NULL,
    "graduationDate" TIMESTAMP(3) NOT NULL,
    "graduationPlace" TEXT NOT NULL,
    "employmentDate" TIMESTAMP(3) NOT NULL,
    "hasTraining" BOOLEAN NOT NULL DEFAULT false,
    "trainingDate" TIMESTAMP(3),
    "trainingPlace" TEXT,
    "hasPracticeCert" BOOLEAN NOT NULL DEFAULT false,
    "practiceCertNumber" TEXT,
    "practiceCertDate" TIMESTAMP(3),
    "practiceCertPlace" TEXT,
    "status" "PersonnelStatus" NOT NULL DEFAULT 'ACTIVE',
    "attachments" TEXT,
    "contractFile" TEXT,
    "diplomaFile" TEXT,
    "healthCheckFile" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Personnel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResignationRecord" (
    "id" TEXT NOT NULL,
    "personnelId" TEXT NOT NULL,
    "resignationDate" TIMESTAMP(3) NOT NULL,
    "reason" TEXT NOT NULL,
    "reportedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reportedBy" TEXT NOT NULL,

    CONSTRAINT "ResignationRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonnelChangeLog" (
    "id" TEXT NOT NULL,
    "personnelId" TEXT NOT NULL,
    "changeType" TEXT NOT NULL,
    "oldHasPracticeCert" BOOLEAN,
    "oldPracticeCertNumber" TEXT,
    "oldPracticeCertDate" TIMESTAMP(3),
    "oldPracticeCertPlace" TEXT,
    "oldHasTraining" BOOLEAN,
    "oldTrainingDate" TIMESTAMP(3),
    "oldTrainingPlace" TEXT,
    "newHasPracticeCert" BOOLEAN,
    "newPracticeCertNumber" TEXT,
    "newPracticeCertDate" TIMESTAMP(3),
    "newPracticeCertPlace" TEXT,
    "newHasTraining" BOOLEAN,
    "newTrainingDate" TIMESTAMP(3),
    "newTrainingPlace" TEXT,
    "proofFile" TEXT NOT NULL,
    "changedBy" TEXT NOT NULL,
    "facilityName" TEXT NOT NULL,
    "personnelName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonnelChangeLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Facility_userId_key" ON "Facility"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Facility_licenseNumber_key" ON "Facility"("licenseNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Personnel_idCardNumber_key" ON "Personnel"("idCardNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ResignationRecord_personnelId_key" ON "ResignationRecord"("personnelId");

-- AddForeignKey
ALTER TABLE "Facility" ADD CONSTRAINT "Facility_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Personnel" ADD CONSTRAINT "Personnel_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResignationRecord" ADD CONSTRAINT "ResignationRecord_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "Personnel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonnelChangeLog" ADD CONSTRAINT "PersonnelChangeLog_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "Personnel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
