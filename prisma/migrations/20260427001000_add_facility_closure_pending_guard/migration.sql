-- Prevent duplicate in-flight closure reports for the same facility.
CREATE UNIQUE INDEX "FacilityClosureReport_one_pending_per_facility_idx"
ON "FacilityClosureReport"("facilityId")
WHERE "status" = 'PENDING';
