-- Idempotent baseline migration matching initial schema (commit 6c247721)
-- Safe on both an empty database (for prisma migrate dev) and an existing db-pushed database.

DO $$ BEGIN CREATE TYPE "StaffRole" AS ENUM ('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST', 'ASSISTANT'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "WorkCategory" AS ENUM ('SOINS_CONSERVATEURS', 'ORTHOPEDIE_DENTO_FACIALE', 'IMPLANTS', 'CHIRURGIE', 'PARODONTOLOGIE', 'PROTHESE_FIXE', 'PROTHESE_AMOVIBLE', 'BLANCHIMENT', 'TRAITEMENT_MEDICAMENTEUX'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "AppointmentStatus" AS ENUM ('BOOKED', 'PATIENT_CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'NO_SHOW', 'CANCELLED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "DayShift" AS ENUM ('MORNING_4H', 'AFTERNOON_3H'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "QueueStatus" AS ENUM ('WAITING_IN_CLINIC', 'STEPPED_OUT', 'CALLED_BACK', 'IN_CHAIR', 'DONE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BARIDI_MOB'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "StaffUser" (
  "id" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "username" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" "StaffRole" NOT NULL,
  "pcStation" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StaffUser_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "StaffUser_username_key" ON "StaffUser"("username");

CREATE TABLE IF NOT EXISTS "Patient" (
  "id" TEXT NOT NULL,
  "surname" TEXT NOT NULL,
  "firstName" TEXT NOT NULL,
  "telephone" TEXT NOT NULL,
  "isNewPatient" BOOLEAN NOT NULL DEFAULT true,
  "hasRiskAlert" BOOLEAN NOT NULL DEFAULT false,
  "fcmPushToken" TEXT,
  "appAccountActivated" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Patient_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Patient_telephone_key" ON "Patient"("telephone");
CREATE INDEX IF NOT EXISTS "Patient_telephone_idx" ON "Patient"("telephone");
CREATE INDEX IF NOT EXISTS "Patient_surname_firstName_idx" ON "Patient"("surname", "firstName");

CREATE TABLE IF NOT EXISTS "MedicalAlert" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "hasHeartProblem" BOOLEAN NOT NULL DEFAULT false,
  "hasDiabetes" BOOLEAN NOT NULL DEFAULT false,
  "hasHighBloodPressure" BOOLEAN NOT NULL DEFAULT false,
  "otherConditions" TEXT,
  "isTreatmentSuspended" BOOLEAN NOT NULL DEFAULT false,
  "suspensionReason" TEXT,
  "enteredById" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MedicalAlert_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "MedicalAlert_patientId_key" ON "MedicalAlert"("patientId");
DO $$ BEGIN
  ALTER TABLE "MedicalAlert" ADD CONSTRAINT "MedicalAlert_patientId_fkey"
    FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "MedicalAlert" ADD CONSTRAINT "MedicalAlert_enteredById_fkey"
    FOREIGN KEY ("enteredById") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "TreatmentPlan" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "workCategory" "WorkCategory" NOT NULL,
  "oralProposalNotes" TEXT,
  "progressSummary" TEXT,
  "totalPriceDA" INTEGER NOT NULL,
  "totalPaidDA" INTEGER NOT NULL DEFAULT 0,
  "remainingBalanceDA" INTEGER NOT NULL,
  "isCompleted" BOOLEAN NOT NULL DEFAULT false,
  "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TreatmentPlan_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "TreatmentPlan_patientId_isCompleted_idx" ON "TreatmentPlan"("patientId", "isCompleted");
DO $$ BEGIN
  ALTER TABLE "TreatmentPlan" ADD CONSTRAINT "TreatmentPlan_patientId_fkey"
    FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "Appointment" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "treatmentPlanId" TEXT,
  "appointmentDate" DATE NOT NULL,
  "shift" "DayShift" NOT NULL DEFAULT 'MORNING_4H',
  "exactSlotTime" TIMESTAMP(3),
  "isNewPatientSlot" BOOLEAN NOT NULL DEFAULT false,
  "progressNote" TEXT,
  "status" "AppointmentStatus" NOT NULL DEFAULT 'BOOKED',
  "reminder24hSent" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Appointment_appointmentDate_exactSlotTime_key" ON "Appointment"("appointmentDate", "exactSlotTime");
CREATE INDEX IF NOT EXISTS "Appointment_appointmentDate_isNewPatientSlot_status_idx" ON "Appointment"("appointmentDate", "isNewPatientSlot", "status");
DO $$ BEGIN
  ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_patientId_fkey"
    FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_treatmentPlanId_fkey"
    FOREIGN KEY ("treatmentPlanId") REFERENCES "TreatmentPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "WaitingQueueItem" (
  "id" TEXT NOT NULL,
  "queueDate" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "patientId" TEXT NOT NULL,
  "appointmentId" TEXT,
  "queuePosition" INTEGER NOT NULL,
  "isEmergency" BOOLEAN NOT NULL DEFAULT false,
  "isNewPatientPriority" BOOLEAN NOT NULL DEFAULT false,
  "status" "QueueStatus" NOT NULL DEFAULT 'WAITING_IN_CLINIC',
  "estimatedDurationMins" INTEGER NOT NULL DEFAULT 18,
  "estimatedStartTime" TIMESTAMP(3),
  "checkedInAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "calledBackAt" TIMESTAMP(3),
  "enteredChairAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  CONSTRAINT "WaitingQueueItem_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "WaitingQueueItem_appointmentId_key" ON "WaitingQueueItem"("appointmentId");
CREATE INDEX IF NOT EXISTS "WaitingQueueItem_queueDate_status_queuePosition_idx" ON "WaitingQueueItem"("queueDate", "status", "queuePosition");
DO $$ BEGIN
  ALTER TABLE "WaitingQueueItem" ADD CONSTRAINT "WaitingQueueItem_patientId_fkey"
    FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "WaitingQueueItem" ADD CONSTRAINT "WaitingQueueItem_appointmentId_fkey"
    FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "ClinicalSession" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "treatmentPlanId" TEXT,
  "sessionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "workPerformed" "WorkCategory" NOT NULL,
  "progressNotes" TEXT NOT NULL,
  "postOpInstructions" TEXT,
  "nextSessionDateFixed" DATE,
  "recordedById" TEXT NOT NULL,
  CONSTRAINT "ClinicalSession_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ClinicalSession_patientId_sessionDate_idx" ON "ClinicalSession"("patientId", "sessionDate" DESC);
DO $$ BEGIN
  ALTER TABLE "ClinicalSession" ADD CONSTRAINT "ClinicalSession_patientId_fkey"
    FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ClinicalSession" ADD CONSTRAINT "ClinicalSession_treatmentPlanId_fkey"
    FOREIGN KEY ("treatmentPlanId") REFERENCES "TreatmentPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ClinicalSession" ADD CONSTRAINT "ClinicalSession_recordedById_fkey"
    FOREIGN KEY ("recordedById") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "Payment" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "treatmentPlanId" TEXT NOT NULL,
  "clinicalSessionId" TEXT,
  "amountPaidDA" INTEGER NOT NULL,
  "codedNote" TEXT,
  "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'CASH',
  "paymentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "recordedById" TEXT NOT NULL,
  CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Payment_paymentDate_idx" ON "Payment"("paymentDate");
CREATE INDEX IF NOT EXISTS "Payment_patientId_treatmentPlanId_idx" ON "Payment"("patientId", "treatmentPlanId");
DO $$ BEGIN
  ALTER TABLE "Payment" ADD CONSTRAINT "Payment_patientId_fkey"
    FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Payment" ADD CONSTRAINT "Payment_treatmentPlanId_fkey"
    FOREIGN KEY ("treatmentPlanId") REFERENCES "TreatmentPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Payment" ADD CONSTRAINT "Payment_clinicalSessionId_fkey"
    FOREIGN KEY ("clinicalSessionId") REFERENCES "ClinicalSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Payment" ADD CONSTRAINT "Payment_recordedById_fkey"
    FOREIGN KEY ("recordedById") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "Prescription" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "clinicalSessionId" TEXT,
  "issuedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "medicationsJson" JSONB NOT NULL,
  "careInstructions" TEXT,
  CONSTRAINT "Prescription_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Prescription_patientId_issuedDate_idx" ON "Prescription"("patientId", "issuedDate" DESC);
DO $$ BEGIN
  ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_patientId_fkey"
    FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_clinicalSessionId_fkey"
    FOREIGN KEY ("clinicalSessionId") REFERENCES "ClinicalSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "ClinicBroadcast" (
  "id" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "holidayStartDate" DATE,
  "holidayEndDate" DATE,
  "isPinnedOnMobile" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClinicBroadcast_pkey" PRIMARY KEY ("id")
);
