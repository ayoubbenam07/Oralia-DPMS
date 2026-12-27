-- Migration: Structured Anamnèse fields, per-item controlled status, suspension actor/time, and immutable history table

ALTER TABLE "MedicalAlert"
  ADD COLUMN IF NOT EXISTS "heart_controlled" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "diabetes_controlled" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "hypertension_controlled" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "allergies" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "allergies_controlled" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "has_anticoagulants" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "anticoagulants_controlled" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "is_pregnant" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "pregnancy_controlled" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "other_controlled" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "suspended_by_id" TEXT,
  ADD COLUMN IF NOT EXISTS "suspended_at" TIMESTAMP(3);

ALTER TABLE "MedicalAlert" DROP CONSTRAINT IF EXISTS "MedicalAlert_suspended_by_id_fkey";
ALTER TABLE "MedicalAlert" ADD CONSTRAINT "MedicalAlert_suspended_by_id_fkey"
  FOREIGN KEY ("suspended_by_id") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "medical_alert_history" (
  "id" TEXT NOT NULL,
  "medical_alert_id" TEXT NOT NULL,
  "patient_id" TEXT NOT NULL,
  "has_heart_problem" BOOLEAN NOT NULL DEFAULT false,
  "heart_controlled" BOOLEAN,
  "has_diabetes" BOOLEAN NOT NULL DEFAULT false,
  "diabetes_controlled" BOOLEAN,
  "has_high_blood_pressure" BOOLEAN NOT NULL DEFAULT false,
  "hypertension_controlled" BOOLEAN,
  "allergies" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "allergies_controlled" BOOLEAN,
  "has_anticoagulants" BOOLEAN NOT NULL DEFAULT false,
  "anticoagulants_controlled" BOOLEAN,
  "is_pregnant" BOOLEAN NOT NULL DEFAULT false,
  "pregnancy_controlled" BOOLEAN,
  "other_conditions" TEXT,
  "other_controlled" BOOLEAN,
  "is_treatment_suspended" BOOLEAN NOT NULL DEFAULT false,
  "suspension_reason" TEXT,
  "suspended_by_id" TEXT,
  "suspended_at" TIMESTAMP(3),
  "recorded_by_id" TEXT NOT NULL,
  "change_note" TEXT,
  "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "medical_alert_history_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "medical_alert_history_patient_id_recorded_at_idx"
  ON "medical_alert_history"("patient_id", "recorded_at" DESC);
CREATE INDEX IF NOT EXISTS "medical_alert_history_medical_alert_id_recorded_at_idx"
  ON "medical_alert_history"("medical_alert_id", "recorded_at" DESC);

ALTER TABLE "medical_alert_history" ADD CONSTRAINT "medical_alert_history_medical_alert_id_fkey"
  FOREIGN KEY ("medical_alert_id") REFERENCES "MedicalAlert"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "medical_alert_history" ADD CONSTRAINT "medical_alert_history_patient_id_fkey"
  FOREIGN KEY ("patient_id") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "medical_alert_history" ADD CONSTRAINT "medical_alert_history_recorded_by_id_fkey"
  FOREIGN KEY ("recorded_by_id") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Enforce append-only semantics on medical_alert_history
CREATE OR REPLACE FUNCTION fn_prevent_medical_alert_history_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'medical_alert_history is append-only; rows cannot be updated or deleted';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_medical_alert_history_immutable ON "medical_alert_history";
CREATE TRIGGER trg_medical_alert_history_immutable
  BEFORE UPDATE OR DELETE ON "medical_alert_history"
  FOR EACH ROW
  EXECUTE FUNCTION fn_prevent_medical_alert_history_mutation();
