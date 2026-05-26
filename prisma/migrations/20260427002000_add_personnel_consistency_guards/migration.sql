-- Enforce complete detail fields for new or updated personnel records.
-- NOT VALID keeps existing legacy rows from blocking deployment.
ALTER TABLE "Personnel"
ADD CONSTRAINT "Personnel_training_fields_complete_check"
CHECK (
  "hasTraining" = false
  OR (
    "trainingDate" IS NOT NULL
    AND NULLIF(btrim("trainingPlace"), '') IS NOT NULL
  )
) NOT VALID;

ALTER TABLE "Personnel"
ADD CONSTRAINT "Personnel_practice_cert_fields_complete_check"
CHECK (
  "hasPracticeCert" = false
  OR (
    "practiceCertNumber" IS NOT NULL
    AND NULLIF(btrim("practiceCertNumber"), '') IS NOT NULL
    AND "practiceCertDate" IS NOT NULL
    AND "practiceCertPlace" IS NOT NULL
    AND NULLIF(btrim("practiceCertPlace"), '') IS NOT NULL
  )
) NOT VALID;
