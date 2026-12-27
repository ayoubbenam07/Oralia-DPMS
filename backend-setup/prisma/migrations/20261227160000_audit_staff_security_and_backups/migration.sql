-- Migration: Staff security fields, sessions, login attempts, security policy, permissions,
-- notifications, immutable audit_log, and backup_log.

CREATE TYPE "LoginOutcome" AS ENUM ('SUCCESS', 'FAILED', 'LOCKED');
CREATE TYPE "BackupStatus" AS ENUM ('STARTED', 'COMPLETED', 'FAILED');

ALTER TABLE "StaffUser"
  ADD COLUMN IF NOT EXISTS "can_view_totals" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "failed_login_attempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "locked_until" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "must_change_password" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "last_login_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "password_changed_at" TIMESTAMP(3);

UPDATE "StaffUser" SET "can_view_totals" = true WHERE "role" = 'DENTIST';

ALTER TABLE "StaffUser" DROP CONSTRAINT IF EXISTS "StaffUser_can_view_totals_dentist_chk";
ALTER TABLE "StaffUser" ADD CONSTRAINT "StaffUser_can_view_totals_dentist_chk"
  CHECK ("role" = 'DENTIST' OR "can_view_totals" = false);

CREATE TABLE IF NOT EXISTS "staff_session" (
  "id" TEXT NOT NULL,
  "staff_user_id" TEXT NOT NULL,
  "refresh_token_hash" TEXT NOT NULL,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "revoked_at" TIMESTAMP(3),
  "ip_address" TEXT,
  "user_agent" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "staff_session_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "staff_session_refresh_token_hash_key" ON "staff_session"("refresh_token_hash");
CREATE INDEX IF NOT EXISTS "staff_session_staff_user_id_revoked_at_idx" ON "staff_session"("staff_user_id", "revoked_at");
ALTER TABLE "staff_session" ADD CONSTRAINT "staff_session_staff_user_id_fkey"
  FOREIGN KEY ("staff_user_id") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "login_attempt" (
  "id" TEXT NOT NULL,
  "staff_user_id" TEXT,
  "username" TEXT NOT NULL,
  "station" TEXT,
  "outcome" "LoginOutcome" NOT NULL,
  "detail" TEXT,
  "ip_address" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "login_attempt_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "login_attempt_username_created_at_idx" ON "login_attempt"("username", "created_at" DESC);
ALTER TABLE "login_attempt" ADD CONSTRAINT "login_attempt_staff_user_id_fkey"
  FOREIGN KEY ("staff_user_id") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "security_policy" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "idle_lock_minutes" INTEGER NOT NULL DEFAULT 5,
  "max_failed_attempts" INTEGER NOT NULL DEFAULT 5,
  "lock_duration_minutes" INTEGER NOT NULL DEFAULT 15,
  "min_password_length" INTEGER NOT NULL DEFAULT 12,
  "updated_by_id" TEXT,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "security_policy_pkey" PRIMARY KEY ("id")
);

INSERT INTO "security_policy" ("id", "idle_lock_minutes", "max_failed_attempts", "lock_duration_minutes", "min_password_length", "updated_at")
VALUES ('default', 5, 5, 15, 12, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

CREATE TABLE IF NOT EXISTS "role_permission" (
  "role" "StaffRole" NOT NULL,
  "zone" TEXT NOT NULL,
  "allowed" BOOLEAN NOT NULL DEFAULT false,
  "updated_by_id" TEXT,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "role_permission_pkey" PRIMARY KEY ("role", "zone")
);

CREATE TABLE IF NOT EXISTS "clinic_notification" (
  "id" TEXT NOT NULL,
  "target_role" "StaffRole",
  "target_user_id" TEXT,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "is_read" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "clinic_notification_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "clinic_notification_target_role_is_read_created_at_idx"
  ON "clinic_notification"("target_role", "is_read", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "audit_log" (
  "id" TEXT NOT NULL,
  "actor_id" TEXT,
  "actor_role" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "object_type" TEXT NOT NULL,
  "object_id" TEXT NOT NULL,
  "before_json" JSONB,
  "after_json" JSONB,
  "ip_address" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "audit_log_object_type_object_id_created_at_idx"
  ON "audit_log"("object_type", "object_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "audit_log_actor_id_created_at_idx"
  ON "audit_log"("actor_id", "created_at" DESC);
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_fkey"
  FOREIGN KEY ("actor_id") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE OR REPLACE FUNCTION fn_prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only; rows cannot be updated or deleted';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_log_append_only ON "audit_log";
CREATE TRIGGER trg_audit_log_append_only
  BEFORE UPDATE OR DELETE ON "audit_log"
  FOR EACH ROW
  EXECUTE FUNCTION fn_prevent_audit_log_mutation();

CREATE TABLE IF NOT EXISTS "backup_log" (
  "id" TEXT NOT NULL,
  "backup_type" TEXT NOT NULL,
  "status" "BackupStatus" NOT NULL DEFAULT 'STARTED',
  "file_path" TEXT,
  "size_bytes" BIGINT,
  "checksum_sha256" TEXT,
  "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMP(3),
  "triggered_by_id" TEXT,
  "notes" TEXT,
  CONSTRAINT "backup_log_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "backup_log_started_at_idx" ON "backup_log"("started_at" DESC);
ALTER TABLE "backup_log" ADD CONSTRAINT "backup_log_triggered_by_id_fkey"
  FOREIGN KEY ("triggered_by_id") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
