-- Migration: Oralia mobile consent and minimal-data sync outbox

CREATE TABLE IF NOT EXISTS "oralia_consent" (
  "id" TEXT NOT NULL,
  "patient_id" TEXT NOT NULL,
  "accepted" BOOLEAN NOT NULL,
  "consented_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "recorded_by_id" TEXT,
  "withdrawn_at" TIMESTAMP(3),
  "notes" TEXT,
  CONSTRAINT "oralia_consent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "oralia_consent_patient_id_consented_at_idx"
  ON "oralia_consent"("patient_id", "consented_at" DESC);
ALTER TABLE "oralia_consent" ADD CONSTRAINT "oralia_consent_patient_id_fkey"
  FOREIGN KEY ("patient_id") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "oralia_consent" ADD CONSTRAINT "oralia_consent_recorded_by_id_fkey"
  FOREIGN KEY ("recorded_by_id") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "oralia_sync_outbox" (
  "id" TEXT NOT NULL,
  "appointment_token" TEXT NOT NULL,
  "queue_item_id" TEXT,
  "patients_ahead" INTEGER NOT NULL,
  "estimated_wait_mins" INTEGER NOT NULL,
  "call_flag" BOOLEAN NOT NULL DEFAULT false,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "dispatched_at" TIMESTAMP(3),
  CONSTRAINT "oralia_sync_outbox_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "oralia_sync_outbox_status_created_at_idx"
  ON "oralia_sync_outbox"("status", "created_at");
CREATE INDEX IF NOT EXISTS "oralia_sync_outbox_appointment_token_idx"
  ON "oralia_sync_outbox"("appointment_token");
ALTER TABLE "oralia_sync_outbox" ADD CONSTRAINT "oralia_sync_outbox_queue_item_id_fkey"
  FOREIGN KEY ("queue_item_id") REFERENCES "WaitingQueueItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
