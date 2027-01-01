-- Idempotent sync migration for E1-E22 patient dossier columns & tables added to schema.prisma
-- Safe to run on both fresh databases (before 20261229180000_grant_patient_dossier_tables)
-- and databases previously synced with `prisma db push`.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PatientStatus') THEN
    CREATE TYPE "PatientStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
  END IF;
END $$;

ALTER TABLE "MedicalAlert"
  ADD COLUMN IF NOT EXISTS "currentMedications" TEXT,
  ADD COLUMN IF NOT EXISTS "hasBleedingDisorder" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Patient"
  ADD COLUMN IF NOT EXISTS "birthDate" DATE,
  ADD COLUMN IF NOT EXISTS "dossierId" TEXT,
  ADD COLUMN IF NOT EXISTS "gender" TEXT,
  ADD COLUMN IF NOT EXISTS "oraliaConsent" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "profession" TEXT,
  ADD COLUMN IF NOT EXISTS "status" "PatientStatus" NOT NULL DEFAULT 'ACTIVE';

ALTER TABLE "Prescription"
  ADD COLUMN IF NOT EXISTS "allergyConflictsJson" JSONB,
  ADD COLUMN IF NOT EXISTS "confirmedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "confirmedBy" TEXT,
  ADD COLUMN IF NOT EXISTS "dentistConfirmedOverride" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "notes" TEXT,
  ADD COLUMN IF NOT EXISTS "prescriber" TEXT,
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'READY';

CREATE TABLE IF NOT EXISTS "PatientAllergy" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "substance" TEXT NOT NULL,
    "classTag" TEXT NOT NULL DEFAULT 'OTHER',
    "severity" TEXT NOT NULL DEFAULT 'MODERATE',
    "reaction" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recordedBy" TEXT,

    CONSTRAINT "PatientAllergy_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PatientToothRecord" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "fdi" INTEGER NOT NULL,
    "condition" TEXT NOT NULL DEFAULT 'HEALTHY',
    "surfaces" JSONB NOT NULL DEFAULT '[]',
    "notes" TEXT,
    "history" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PatientToothRecord_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PatientPerioSite" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "fdi" INTEGER NOT NULL,
    "pocketDepths" JSONB NOT NULL DEFAULT '[2,2,3,2,2,3]',
    "bleeding" BOOLEAN NOT NULL DEFAULT false,
    "mobility" INTEGER NOT NULL DEFAULT 0,
    "recessionMm" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PatientPerioSite_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PatientImaging" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "modality" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "toothFdi" INTEGER,
    "notes" TEXT,
    "uploadedBy" TEXT,

    CONSTRAINT "PatientImaging_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PatientDocument" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "signed" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "notes" TEXT,

    CONSTRAINT "PatientDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PatientCommunication" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "direction" TEXT NOT NULL DEFAULT 'OUTBOUND',
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'DELIVERED',
    "author" TEXT,

    CONSTRAINT "PatientCommunication_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PatientNoteTask" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'TASK',
    "title" TEXT NOT NULL,
    "body" TEXT,
    "dueDate" DATE,
    "assignedTo" TEXT,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "author" TEXT,

    CONSTRAINT "PatientNoteTask_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PatientFamilyLink" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "relatedPatientId" TEXT NOT NULL,
    "relation" TEXT NOT NULL,

    CONSTRAINT "PatientFamilyLink_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PatientAllergy_patientId_idx" ON "PatientAllergy"("patientId");
CREATE UNIQUE INDEX IF NOT EXISTS "PatientToothRecord_patientId_fdi_key" ON "PatientToothRecord"("patientId", "fdi");
CREATE UNIQUE INDEX IF NOT EXISTS "PatientPerioSite_patientId_fdi_key" ON "PatientPerioSite"("patientId", "fdi");
CREATE INDEX IF NOT EXISTS "PatientImaging_patientId_date_idx" ON "PatientImaging"("patientId", "date" DESC);
CREATE INDEX IF NOT EXISTS "PatientDocument_patientId_createdAt_idx" ON "PatientDocument"("patientId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "PatientCommunication_patientId_sentAt_idx" ON "PatientCommunication"("patientId", "sentAt" DESC);
CREATE INDEX IF NOT EXISTS "PatientNoteTask_patientId_createdAt_idx" ON "PatientNoteTask"("patientId", "createdAt" DESC);
CREATE UNIQUE INDEX IF NOT EXISTS "PatientFamilyLink_patientId_relatedPatientId_key" ON "PatientFamilyLink"("patientId", "relatedPatientId");
CREATE UNIQUE INDEX IF NOT EXISTS "Patient_dossierId_key" ON "Patient"("dossierId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PatientAllergy_patientId_fkey') THEN
    ALTER TABLE "PatientAllergy" ADD CONSTRAINT "PatientAllergy_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PatientToothRecord_patientId_fkey') THEN
    ALTER TABLE "PatientToothRecord" ADD CONSTRAINT "PatientToothRecord_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PatientPerioSite_patientId_fkey') THEN
    ALTER TABLE "PatientPerioSite" ADD CONSTRAINT "PatientPerioSite_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PatientImaging_patientId_fkey') THEN
    ALTER TABLE "PatientImaging" ADD CONSTRAINT "PatientImaging_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PatientDocument_patientId_fkey') THEN
    ALTER TABLE "PatientDocument" ADD CONSTRAINT "PatientDocument_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PatientCommunication_patientId_fkey') THEN
    ALTER TABLE "PatientCommunication" ADD CONSTRAINT "PatientCommunication_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PatientNoteTask_patientId_fkey') THEN
    ALTER TABLE "PatientNoteTask" ADD CONSTRAINT "PatientNoteTask_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PatientFamilyLink_patientId_fkey') THEN
    ALTER TABLE "PatientFamilyLink" ADD CONSTRAINT "PatientFamilyLink_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PatientFamilyLink_relatedPatientId_fkey') THEN
    ALTER TABLE "PatientFamilyLink" ADD CONSTRAINT "PatientFamilyLink_relatedPatientId_fkey" FOREIGN KEY ("relatedPatientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
