-- Migration: Replace ON DELETE CASCADE with RESTRICT on clinical/payment tables
-- and add soft-delete (is_archived, archived_at, archived_by_id) columns.

-- 1. Replace ON DELETE CASCADE with ON DELETE RESTRICT / SET NULL
ALTER TABLE "MedicalAlert" DROP CONSTRAINT IF EXISTS "MedicalAlert_patientId_fkey";
ALTER TABLE "MedicalAlert" ADD CONSTRAINT "MedicalAlert_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "TreatmentPlan" DROP CONSTRAINT IF EXISTS "TreatmentPlan_patientId_fkey";
ALTER TABLE "TreatmentPlan" ADD CONSTRAINT "TreatmentPlan_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Appointment" DROP CONSTRAINT IF EXISTS "Appointment_patientId_fkey";
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "WaitingQueueItem" DROP CONSTRAINT IF EXISTS "WaitingQueueItem_patientId_fkey";
ALTER TABLE "WaitingQueueItem" ADD CONSTRAINT "WaitingQueueItem_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ClinicalSession" DROP CONSTRAINT IF EXISTS "ClinicalSession_patientId_fkey";
ALTER TABLE "ClinicalSession" ADD CONSTRAINT "ClinicalSession_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Payment" DROP CONSTRAINT IF EXISTS "Payment_patientId_fkey";
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "TreatmentEstimate" DROP CONSTRAINT IF EXISTS "TreatmentEstimate_patientId_fkey";
ALTER TABLE "TreatmentEstimate" ADD CONSTRAINT "TreatmentEstimate_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "TreatmentEstimateVersion" DROP CONSTRAINT IF EXISTS "TreatmentEstimateVersion_estimateId_fkey";
ALTER TABLE "TreatmentEstimateVersion" ADD CONSTRAINT "TreatmentEstimateVersion_estimateId_fkey"
  FOREIGN KEY ("estimateId") REFERENCES "TreatmentEstimate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "CareSheet" DROP CONSTRAINT IF EXISTS "CareSheet_patientId_fkey";
ALTER TABLE "CareSheet" ADD CONSTRAINT "CareSheet_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Prescription" DROP CONSTRAINT IF EXISTS "Prescription_patientId_fkey";
ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Payment" DROP CONSTRAINT IF EXISTS "Payment_reversalOfId_fkey";
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_reversalOfId_fkey"
  FOREIGN KEY ("reversalOfId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 2. Add soft-delete columns (additive, default false)
ALTER TABLE "Patient"
  ADD COLUMN IF NOT EXISTS "is_archived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "archived_by_id" TEXT;

ALTER TABLE "MedicalAlert"
  ADD COLUMN IF NOT EXISTS "is_archived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "archived_by_id" TEXT;

ALTER TABLE "TreatmentPlan"
  ADD COLUMN IF NOT EXISTS "is_archived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "archived_by_id" TEXT;

ALTER TABLE "Appointment"
  ADD COLUMN IF NOT EXISTS "is_archived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "archived_by_id" TEXT;

ALTER TABLE "WaitingQueueItem"
  ADD COLUMN IF NOT EXISTS "is_archived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "archived_by_id" TEXT;

ALTER TABLE "ClinicalSession"
  ADD COLUMN IF NOT EXISTS "is_archived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "archived_by_id" TEXT;

ALTER TABLE "TreatmentEstimate"
  ADD COLUMN IF NOT EXISTS "is_archived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "archived_by_id" TEXT;

ALTER TABLE "CareSheet"
  ADD COLUMN IF NOT EXISTS "is_archived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "archived_by_id" TEXT;

ALTER TABLE "Prescription"
  ADD COLUMN IF NOT EXISTS "is_archived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "archived_by_id" TEXT;

-- 3. Indexes aligned with Prisma schema
DROP INDEX IF EXISTS "TreatmentPlan_patientId_isCompleted_idx";
CREATE INDEX IF NOT EXISTS "TreatmentPlan_patientId_isCompleted_is_archived_idx"
  ON "TreatmentPlan"("patientId", "isCompleted", "is_archived");
CREATE INDEX IF NOT EXISTS "Patient_is_archived_idx" ON "Patient"("is_archived");
CREATE INDEX IF NOT EXISTS "Appointment_is_archived_idx" ON "Appointment"("is_archived");
CREATE INDEX IF NOT EXISTS "ClinicalSession_is_archived_idx" ON "ClinicalSession"("is_archived");
