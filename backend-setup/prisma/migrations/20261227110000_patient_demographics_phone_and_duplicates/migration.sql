-- Migration: Patient demographics, shared non-unique phone, sequential file_number, and duplicate lookup indexes

CREATE TYPE "PatientSex" AS ENUM ('M', 'F');

CREATE SEQUENCE IF NOT EXISTS patient_file_number_seq START 1 INCREMENT 1;

-- Drop UNIQUE constraint on telephone (keep non-unique index)
DROP INDEX IF EXISTS "Patient_telephone_key";

ALTER TABLE "Patient"
  ADD COLUMN IF NOT EXISTS "file_number" TEXT,
  ADD COLUMN IF NOT EXISTS "normalized_phone" TEXT,
  ADD COLUMN IF NOT EXISTS "phone_shared" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "date_of_birth" DATE,
  ADD COLUMN IF NOT EXISTS "sex" "PatientSex",
  ADD COLUMN IF NOT EXISTS "address" TEXT,
  ADD COLUMN IF NOT EXISTS "commune" TEXT,
  ADD COLUMN IF NOT EXISTS "emergency_contact_name" TEXT,
  ADD COLUMN IF NOT EXISTS "emergency_contact_phone" TEXT,
  ADD COLUMN IF NOT EXISTS "no_smartphone" BOOLEAN NOT NULL DEFAULT false;

-- Backfill normalized_phone and sequential file_number for existing rows
UPDATE "Patient"
SET "normalized_phone" = regexp_replace(
  regexp_replace(regexp_replace("telephone", '[^0-9+]', '', 'g'), '^\+213', '0'),
  '^00213',
  '0'
)
WHERE "normalized_phone" IS NULL;

WITH numbered AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt" ASC, "id" ASC) AS rn
  FROM "Patient"
  WHERE "file_number" IS NULL
)
UPDATE "Patient" p
SET "file_number" = 'P-' || lpad(numbered.rn::text, 4, '0')
FROM numbered
WHERE p."id" = numbered."id";

SELECT setval(
  'patient_file_number_seq',
  GREATEST(COALESCE((SELECT MAX(substring("file_number" FROM 3)::INTEGER) FROM "Patient" WHERE "file_number" ~ '^P-[0-9]+$'), 0), 1),
  EXISTS (SELECT 1 FROM "Patient" WHERE "file_number" ~ '^P-[0-9]+$')
);

-- Trigger to auto-assign file_number and normalized_phone on insert/update
CREATE OR REPLACE FUNCTION fn_patient_defaults()
RETURNS TRIGGER AS $$
DECLARE
  v_clean TEXT;
BEGIN
  IF NEW."file_number" IS NULL OR length(trim(NEW."file_number")) = 0 THEN
    NEW."file_number" := 'P-' || lpad(nextval('patient_file_number_seq')::text, 4, '0');
  END IF;
  IF NEW."telephone" IS NOT NULL THEN
    v_clean := regexp_replace(NEW."telephone", '[^0-9+]', '', 'g');
    v_clean := regexp_replace(v_clean, '^\+213', '0');
    v_clean := regexp_replace(v_clean, '^00213', '0');
    NEW."normalized_phone" := v_clean;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_patient_defaults ON "Patient";
CREATE TRIGGER trg_patient_defaults
  BEFORE INSERT OR UPDATE ON "Patient"
  FOR EACH ROW
  EXECUTE FUNCTION fn_patient_defaults();

CREATE UNIQUE INDEX IF NOT EXISTS "Patient_file_number_key" ON "Patient"("file_number");
CREATE INDEX IF NOT EXISTS "Patient_normalized_phone_idx" ON "Patient"("normalized_phone");
CREATE INDEX IF NOT EXISTS "Patient_dup_name_dob_idx" ON "Patient"(lower("surname"), lower("firstName"), "date_of_birth");
