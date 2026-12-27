-- Migration: Append-only Payment ledger trigger, reversal audit fields, PaymentCode lookup,
-- derived balance view v_treatment_plan_balance, and Phase 1 two-step deprecation of stored totals.

-- 1. Phase 1 deprecation: stored balance columns are no longer source of truth
ALTER TABLE "TreatmentPlan"
  ALTER COLUMN "totalPaidDA" DROP NOT NULL,
  ALTER COLUMN "totalPaidDA" SET DEFAULT 0,
  ALTER COLUMN "remainingBalanceDA" DROP NOT NULL,
  ALTER COLUMN "remainingBalanceDA" SET DEFAULT NULL;

-- 2. PaymentCode lookup table
CREATE TABLE IF NOT EXISTS "payment_code" (
  "code" TEXT NOT NULL,
  "amount_da" INTEGER NOT NULL,
  "label" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_code_pkey" PRIMARY KEY ("code"),
  CONSTRAINT "payment_code_amount_chk" CHECK ("amount_da" > 0)
);

INSERT INTO "payment_code" ("code", "amount_da", "label") VALUES
  ('V1', 1000, 'Versement 1 000 DA'),
  ('V2', 2000, 'Versement 2 000 DA'),
  ('V5', 5000, 'Versement 5 000 DA'),
  ('V10', 10000, 'Versement 10 000 DA'),
  ('V40', 40000, 'Versement 40 000 DA')
ON CONFLICT ("code") DO NOTHING;

-- 3. Reversal metadata on Payment
ALTER TABLE "Payment"
  ADD COLUMN IF NOT EXISTS "reversal_reason" TEXT,
  ADD COLUMN IF NOT EXISTS "requested_by_id" TEXT,
  ADD COLUMN IF NOT EXISTS "approved_by_id" TEXT,
  ADD COLUMN IF NOT EXISTS "approved_at" TIMESTAMP(3);

ALTER TABLE "Payment" DROP CONSTRAINT IF EXISTS "Payment_requested_by_id_fkey";
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_requested_by_id_fkey"
  FOREIGN KEY ("requested_by_id") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Payment" DROP CONSTRAINT IF EXISTS "Payment_approved_by_id_fkey";
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_approved_by_id_fkey"
  FOREIGN KEY ("approved_by_id") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Enforce payment sign & reversal field rules
ALTER TABLE "Payment" DROP CONSTRAINT IF EXISTS "Payment_sign_and_reversal_chk";
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_sign_and_reversal_chk" CHECK (
  (
    "reversalOfId" IS NULL AND "amountPaidDA" > 0
  ) OR (
    "reversalOfId" IS NOT NULL
    AND "amountPaidDA" < 0
    AND "reversal_reason" IS NOT NULL
    AND length(trim("reversal_reason")) > 0
    AND "approved_by_id" IS NOT NULL
    AND "approved_at" IS NOT NULL
  )
);

-- 4. Append-only DB triggers on Payment
CREATE OR REPLACE FUNCTION fn_prevent_payment_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Payment ledger is append-only; updates and deletes are forbidden';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_payment_append_only ON "Payment";
CREATE TRIGGER trg_payment_append_only
  BEFORE UPDATE OR DELETE ON "Payment"
  FOR EACH ROW
  EXECUTE FUNCTION fn_prevent_payment_mutation();

CREATE OR REPLACE FUNCTION fn_validate_payment_reversal()
RETURNS TRIGGER AS $$
DECLARE
  orig_amount INTEGER;
  orig_reversal TEXT;
  approver_role "StaffRole";
  approver_active BOOLEAN;
BEGIN
  IF NEW."reversalOfId" IS NOT NULL THEN
    SELECT "amountPaidDA", "reversalOfId"
      INTO orig_amount, orig_reversal
      FROM "Payment"
      WHERE "id" = NEW."reversalOfId";

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Reversal target payment % does not exist', NEW."reversalOfId";
    END IF;
    IF orig_reversal IS NOT NULL THEN
      RAISE EXCEPTION 'Cannot reverse a reversal payment %', NEW."reversalOfId";
    END IF;
    IF NEW."amountPaidDA" <> -orig_amount THEN
      RAISE EXCEPTION 'Reversal amount (%) must negate original payment (%)', NEW."amountPaidDA", orig_amount;
    END IF;

    SELECT "role", "isActive"
      INTO approver_role, approver_active
      FROM "StaffUser"
      WHERE "id" = NEW."approved_by_id";

    IF NOT FOUND OR approver_role <> 'DENTIST' OR NOT approver_active THEN
      RAISE EXCEPTION 'Payment reversals must be approved by an active DENTIST';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_payment_validate_reversal ON "Payment";
CREATE TRIGGER trg_payment_validate_reversal
  BEFORE INSERT ON "Payment"
  FOR EACH ROW
  EXECUTE FUNCTION fn_validate_payment_reversal();

-- 5. Derived treatment plan balance view (source of truth)
CREATE OR REPLACE VIEW "v_treatment_plan_balance" AS
SELECT
  tp."id" AS "treatmentPlanId",
  tp."patientId",
  tp."workCategory",
  tp."totalPriceDA",
  COALESCE(SUM(CASE WHEN p."reversalOfId" IS NULL THEN p."amountPaidDA" ELSE 0 END), 0)::INTEGER AS "grossPaidDA",
  COALESCE(SUM(CASE WHEN p."reversalOfId" IS NOT NULL THEN ABS(p."amountPaidDA") ELSE 0 END), 0)::INTEGER AS "reversedDA",
  COALESCE(SUM(p."amountPaidDA"), 0)::INTEGER AS "totalPaidDA",
  (tp."totalPriceDA" - COALESCE(SUM(p."amountPaidDA"), 0))::INTEGER AS "remainingBalanceDA",
  tp."isCompleted",
  tp."is_archived" AS "isArchived"
FROM "TreatmentPlan" tp
LEFT JOIN "Payment" p ON p."treatmentPlanId" = tp."id"
GROUP BY tp."id";
