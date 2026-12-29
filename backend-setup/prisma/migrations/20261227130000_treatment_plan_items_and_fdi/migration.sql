-- Migration: Treatment plan items, sessions_planned/sessions_done, and FDI tooth validation

CREATE TYPE "TreatmentItemStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

ALTER TABLE "TreatmentPlan"
  ADD COLUMN IF NOT EXISTS "sessions_planned" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "sessions_done" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS "treatment_plan_item" (
  "id" TEXT NOT NULL,
  "treatment_plan_id" TEXT NOT NULL,
  "clinic_act_id" TEXT,
  "act_name" TEXT NOT NULL,
  "tooth_fdi" INTEGER,
  "price_da" INTEGER NOT NULL,
  "status" "TreatmentItemStatus" NOT NULL DEFAULT 'PLANNED',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "treatment_plan_item_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "treatment_plan_item_tooth_fdi_chk" CHECK (
    "tooth_fdi" IS NULL
    OR ("tooth_fdi" BETWEEN 11 AND 18)
    OR ("tooth_fdi" BETWEEN 21 AND 28)
    OR ("tooth_fdi" BETWEEN 31 AND 38)
    OR ("tooth_fdi" BETWEEN 41 AND 48)
    OR ("tooth_fdi" BETWEEN 51 AND 55)
    OR ("tooth_fdi" BETWEEN 61 AND 65)
    OR ("tooth_fdi" BETWEEN 71 AND 75)
    OR ("tooth_fdi" BETWEEN 81 AND 85)
  ),
  CONSTRAINT "treatment_plan_item_price_chk" CHECK ("price_da" >= 0)
);

CREATE INDEX IF NOT EXISTS "treatment_plan_item_treatment_plan_id_sort_order_idx"
  ON "treatment_plan_item"("treatment_plan_id", "sort_order");

ALTER TABLE "treatment_plan_item" ADD CONSTRAINT "treatment_plan_item_treatment_plan_id_fkey"
  FOREIGN KEY ("treatment_plan_id") REFERENCES "TreatmentPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "treatment_plan_item" ADD CONSTRAINT "treatment_plan_item_clinic_act_id_fkey"
  FOREIGN KEY ("clinic_act_id") REFERENCES "ClinicAct"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ClinicalSession"
  ADD COLUMN IF NOT EXISTS "tooth_fdi" INTEGER;

ALTER TABLE "ClinicalSession" DROP CONSTRAINT IF EXISTS "ClinicalSession_tooth_fdi_chk";
ALTER TABLE "ClinicalSession" ADD CONSTRAINT "ClinicalSession_tooth_fdi_chk" CHECK (
  "tooth_fdi" IS NULL
  OR ("tooth_fdi" BETWEEN 11 AND 18)
  OR ("tooth_fdi" BETWEEN 21 AND 28)
  OR ("tooth_fdi" BETWEEN 31 AND 38)
  OR ("tooth_fdi" BETWEEN 41 AND 48)
  OR ("tooth_fdi" BETWEEN 51 AND 55)
  OR ("tooth_fdi" BETWEEN 61 AND 65)
  OR ("tooth_fdi" BETWEEN 71 AND 75)
  OR ("tooth_fdi" BETWEEN 81 AND 85)
);
