-- Migration: Appointment emergency/cancel/reschedule fields, partial double-booking index,
-- clinic_closure table (weekly + leave closures), and ClinicBroadcast.type enum + blocks_agenda + created_by

CREATE TYPE "ClosureType" AS ENUM ('WEEKLY_RULE', 'ONE_OFF_LEAVE', 'PUBLIC_HOLIDAY');
CREATE TYPE "BroadcastType" AS ENUM (
  'Congés annuels',
  'Fermeture exceptionnelle',
  'Horaires spéciaux',
  'Conseil santé',
  'FAQ'
);

-- 1. Appointment extensions + partial unique index
ALTER TABLE "Appointment"
  ADD COLUMN IF NOT EXISTS "is_emergency" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "cancel_reason" TEXT,
  ADD COLUMN IF NOT EXISTS "cancelled_by_id" TEXT,
  ADD COLUMN IF NOT EXISTS "rescheduled_from_id" TEXT;

ALTER TABLE "Appointment" DROP CONSTRAINT IF EXISTS "Appointment_cancelled_by_id_fkey";
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_cancelled_by_id_fkey"
  FOREIGN KEY ("cancelled_by_id") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Appointment" DROP CONSTRAINT IF EXISTS "Appointment_rescheduled_from_id_fkey";
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_rescheduled_from_id_fkey"
  FOREIGN KEY ("rescheduled_from_id") REFERENCES "Appointment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

DROP INDEX IF EXISTS "Appointment_appointmentDate_exactSlotTime_key";
CREATE UNIQUE INDEX IF NOT EXISTS "Appointment_active_slot_unique"
  ON "Appointment"("appointmentDate", "exactSlotTime")
  WHERE "status" <> 'CANCELLED' AND "is_emergency" = false AND "exactSlotTime" IS NOT NULL;

-- 2. ClinicClosure table + default Friday (5) & Sunday (0) weekly closure rules
CREATE TABLE IF NOT EXISTS "clinic_closure" (
  "id" TEXT NOT NULL,
  "closure_type" "ClosureType" NOT NULL,
  "day_of_week" INTEGER,
  "start_date" DATE,
  "end_date" DATE,
  "reason" TEXT NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_by_id" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "clinic_closure_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "clinic_closure_day_of_week_chk" CHECK ("day_of_week" IS NULL OR ("day_of_week" BETWEEN 0 AND 6))
);

CREATE INDEX IF NOT EXISTS "clinic_closure_closure_type_is_active_idx"
  ON "clinic_closure"("closure_type", "is_active");

ALTER TABLE "clinic_closure" ADD CONSTRAINT "clinic_closure_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "clinic_closure" ("id", "closure_type", "day_of_week", "reason", "is_active")
SELECT 'weekly-closure-friday', 'WEEKLY_RULE', 5, 'Fermeture hebdomadaire (Vendredi)', true
WHERE NOT EXISTS (SELECT 1 FROM "clinic_closure" WHERE "id" = 'weekly-closure-friday');

INSERT INTO "clinic_closure" ("id", "closure_type", "day_of_week", "reason", "is_active")
SELECT 'weekly-closure-sunday', 'WEEKLY_RULE', 0, 'Fermeture hebdomadaire (Dimanche)', true
WHERE NOT EXISTS (SELECT 1 FROM "clinic_closure" WHERE "id" = 'weekly-closure-sunday');

-- 3. ClinicBroadcast enum type, blocks_agenda, created_by_id
ALTER TABLE "ClinicBroadcast"
  ADD COLUMN IF NOT EXISTS "blocks_agenda" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "created_by_id" TEXT;

ALTER TABLE "ClinicBroadcast" DROP CONSTRAINT IF EXISTS "ClinicBroadcast_created_by_id_fkey";
ALTER TABLE "ClinicBroadcast" ADD CONSTRAINT "ClinicBroadcast_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE "ClinicBroadcast"
SET "blocks_agenda" = true
WHERE "type" IN ('HOLIDAY_ANNOUNCEMENT', 'Congés annuels', 'Fermeture exceptionnelle');

ALTER TABLE "ClinicBroadcast"
  ALTER COLUMN "type" TYPE "BroadcastType"
  USING (
    CASE "type"
      WHEN 'HOLIDAY_ANNOUNCEMENT' THEN 'Congés annuels'::"BroadcastType"
      WHEN 'Congés annuels' THEN 'Congés annuels'::"BroadcastType"
      WHEN 'Fermeture exceptionnelle' THEN 'Fermeture exceptionnelle'::"BroadcastType"
      WHEN 'SCHEDULE_CHANGE' THEN 'Horaires spéciaux'::"BroadcastType"
      WHEN 'Horaires spéciaux' THEN 'Horaires spéciaux'::"BroadcastType"
      WHEN 'HEALTH_TIP' THEN 'Conseil santé'::"BroadcastType"
      WHEN 'Conseil santé' THEN 'Conseil santé'::"BroadcastType"
      WHEN 'FAQ' THEN 'FAQ'::"BroadcastType"
      ELSE 'Conseil santé'::"BroadcastType"
    END
  );
