-- Migration: PostgreSQL least-privilege roles, receptionist-safe single-patient view,
-- SECURITY DEFINER payment/audit helpers, and Row-Level Security (RLS) policies.

-- 1. Create application DB roles (NOLOGIN, NOINHERIT, NOSUPERUSER)
DO $$
DECLARE
  r TEXT;
BEGIN
  FOREACH r IN ARRAY ARRAY['app_migration_owner', 'app_dentist', 'app_informaticienne', 'app_receptionist', 'app_assistant']
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('CREATE ROLE %I NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS', r);
    END IF;
  END LOOP;
END $$;

-- Allow current connection user to switch roles via SET LOCAL ROLE
DO $$
BEGIN
  EXECUTE format('GRANT app_dentist, app_informaticienne, app_receptionist, app_assistant TO %I', current_user);
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- 2. Receptionist-safe single-patient balance view (NO clinic-wide totals / aggregates)
CREATE OR REPLACE VIEW "v_patient_balance_lookup"
WITH (security_barrier = true) AS
SELECT
  v."treatmentPlanId",
  v."patientId",
  v."workCategory",
  v."totalPriceDA",
  v."grossPaidDA",
  v."reversedDA",
  v."totalPaidDA",
  v."remainingBalanceDA",
  v."isCompleted",
  v."isArchived"
FROM "v_treatment_plan_balance" v
WHERE
  current_user = 'app_dentist'
  OR current_setting('app.current_role', true) = 'DENTIST'
  OR v."patientId" = NULLIF(current_setting('app.current_patient_id', true), '');

-- 3. SECURITY DEFINER helper for recording cash payments without granting SELECT on Payment to receptionist
CREATE OR REPLACE FUNCTION fn_record_payment(
  p_payment_id TEXT,
  p_patient_id TEXT,
  p_treatment_plan_id TEXT,
  p_clinical_session_id TEXT,
  p_amount_paid_da INTEGER,
  p_coded_note TEXT,
  p_payment_method "PaymentMethod",
  p_recorded_by_id TEXT,
  p_idempotency_key TEXT,
  p_receipt_id TEXT,
  p_receipt_number TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan RECORD;
  v_patient RECORD;
  v_total_paid INTEGER;
  v_remaining INTEGER;
  v_existing RECORD;
  v_existing_receipt RECORD;
  v_payment_date TIMESTAMP(3);
  v_snapshot JSONB;
BEGIN
  -- Serialize against concurrent payments/reversals on the same plan
  SELECT "id", "patientId", "workCategory", "totalPriceDA", "isCompleted", "is_archived"
    INTO v_plan
    FROM "TreatmentPlan"
    WHERE "id" = p_treatment_plan_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Treatment plan not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_plan."patientId" <> p_patient_id THEN
    RAISE EXCEPTION 'Treatment plan does not belong to specified patient' USING ERRCODE = '22023';
  END IF;
  IF p_amount_paid_da <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be positive' USING ERRCODE = '22023';
  END IF;

  -- Check idempotency if provided
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing FROM "Payment" WHERE "idempotencyKey" = p_idempotency_key;
    IF FOUND THEN
      IF v_existing."patientId" <> p_patient_id OR v_existing."treatmentPlanId" <> p_treatment_plan_id OR v_existing."amountPaidDA" <> p_amount_paid_da THEN
        RAISE EXCEPTION 'Idempotency-Key conflict' USING ERRCODE = '23505';
      END IF;
      SELECT * INTO v_existing_receipt FROM "Receipt" WHERE "paymentId" = v_existing."id";
      SELECT COALESCE(SUM("amountPaidDA"), 0)::INTEGER INTO v_total_paid
        FROM "Payment" WHERE "treatmentPlanId" = p_treatment_plan_id;
      v_remaining := v_plan."totalPriceDA" - v_total_paid;
      RETURN jsonb_build_object(
        'replayed', true,
        'payment', to_jsonb(v_existing),
        'receipt', to_jsonb(v_existing_receipt),
        'treatmentPlan', jsonb_build_object(
          'id', v_plan."id",
          'totalPriceDA', v_plan."totalPriceDA",
          'totalPaidDA', v_total_paid,
          'remainingBalanceDA', v_remaining,
          'isCompleted', v_plan."isCompleted"
        )
      );
    END IF;
  END IF;

  SELECT COALESCE(SUM("amountPaidDA"), 0)::INTEGER INTO v_total_paid
    FROM "Payment" WHERE "treatmentPlanId" = p_treatment_plan_id;
  v_remaining := v_plan."totalPriceDA" - v_total_paid;

  IF p_amount_paid_da > v_remaining THEN
    RAISE EXCEPTION 'Payment cannot exceed remaining plan balance' USING ERRCODE = 'P0001';
  END IF;

  SELECT "id", "surname", "firstName", "telephone" INTO v_patient
    FROM "Patient" WHERE "id" = p_patient_id;

  v_payment_date := CURRENT_TIMESTAMP;

  INSERT INTO "Payment" (
    "id", "patientId", "treatmentPlanId", "clinicalSessionId",
    "amountPaidDA", "codedNote", "paymentMethod", "paymentDate",
    "recordedById", "idempotencyKey"
  ) VALUES (
    p_payment_id, p_patient_id, p_treatment_plan_id, p_clinical_session_id,
    p_amount_paid_da, p_coded_note, p_payment_method, v_payment_date,
    p_recorded_by_id, p_idempotency_key
  );

  v_total_paid := v_total_paid + p_amount_paid_da;
  v_remaining := v_plan."totalPriceDA" - v_total_paid;

  v_snapshot := jsonb_build_object(
    'patientName', v_patient."surname" || ' ' || v_patient."firstName",
    'planCategory', v_plan."workCategory",
    'amountPaidDA', p_amount_paid_da,
    'paymentMethod', p_payment_method,
    'paymentDate', to_char(v_payment_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'remainingBalanceDA', v_remaining
  );

  INSERT INTO "Receipt" ("id", "number", "paymentId", "snapshot")
  VALUES (p_receipt_id, p_receipt_number, p_payment_id, v_snapshot);

  RETURN jsonb_build_object(
    'replayed', false,
    'payment', jsonb_build_object(
      'id', p_payment_id,
      'patientId', p_patient_id,
      'treatmentPlanId', p_treatment_plan_id,
      'clinicalSessionId', p_clinical_session_id,
      'amountPaidDA', p_amount_paid_da,
      'codedNote', p_coded_note,
      'paymentMethod', p_payment_method,
      'paymentDate', v_payment_date,
      'recordedById', p_recorded_by_id,
      'idempotencyKey', p_idempotency_key
    ),
    'receipt', jsonb_build_object(
      'id', p_receipt_id,
      'number', p_receipt_number,
      'paymentId', p_payment_id,
      'snapshot', v_snapshot
    ),
    'treatmentPlan', jsonb_build_object(
      'id', v_plan."id",
      'totalPriceDA', v_plan."totalPriceDA",
      'totalPaidDA', v_total_paid,
      'remainingBalanceDA', v_remaining,
      'isCompleted', v_plan."isCompleted"
    )
  );
END;
$$;

-- Scoped single-patient payment list helper (returns only one patient's payments)
CREATE OR REPLACE FUNCTION fn_get_patient_payments(p_patient_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rows JSONB;
BEGIN
  IF p_patient_id IS NULL OR length(trim(p_patient_id)) = 0 THEN
    RAISE EXCEPTION 'patient_id is required';
  END IF;

  SELECT COALESCE(jsonb_agg(row_data ORDER BY (row_data->>'paymentDate') DESC), '[]'::jsonb)
    INTO v_rows
    FROM (
      SELECT jsonb_build_object(
        'id', p."id",
        'patientId', p."patientId",
        'treatmentPlanId', p."treatmentPlanId",
        'clinicalSessionId', p."clinicalSessionId",
        'amountPaidDA', p."amountPaidDA",
        'codedNote', p."codedNote",
        'paymentMethod', p."paymentMethod",
        'paymentDate', p."paymentDate",
        'reversalOfId', p."reversalOfId",
        'reversalReason', p."reversal_reason",
        'receipt', CASE WHEN r."id" IS NOT NULL THEN jsonb_build_object('id', r."id", 'number', r."number", 'snapshot', r."snapshot", 'issuedAt', r."issuedAt") ELSE NULL END,
        'recordedBy', jsonb_build_object('id', su."id", 'fullName', su."fullName", 'role', su."role"),
        'treatmentPlan', jsonb_build_object('id', tp."id", 'workCategory', tp."workCategory", 'totalPriceDA', tp."totalPriceDA")
      ) AS row_data
      FROM "Payment" p
      JOIN "TreatmentPlan" tp ON tp."id" = p."treatmentPlanId"
      JOIN "StaffUser" su ON su."id" = p."recordedById"
      LEFT JOIN "Receipt" r ON r."paymentId" = p."id"
      WHERE p."patientId" = p_patient_id
    ) sub;

  RETURN v_rows;
END;
$$;

-- 4. Least-privilege GRANTs
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO app_dentist, app_informaticienne, app_receptionist, app_assistant;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;

-- Sequences (file number)
GRANT USAGE, SELECT ON SEQUENCE patient_file_number_seq TO app_dentist, app_informaticienne, app_receptionist;

-- app_dentist: full clinical + financial access (Payment/AuditLog still protected by append-only triggers)
GRANT SELECT, INSERT, UPDATE ON
  "StaffUser", "staff_session", "login_attempt", "security_policy", "role_permission",
  "clinic_notification", "backup_log",
  "Patient", "MedicalAlert", "TreatmentPlan", "treatment_plan_item",
  "Appointment", "clinic_closure", "WaitingQueueItem", "ClinicalSession",
  "Receipt", "PaymentCancellationRequest", "CashSession", "Expense", "ClinicAct",
  "TreatmentEstimate", "TreatmentEstimateVersion", "CareSheet",
  "Prescription", "ClinicBroadcast", "oralia_consent", "oralia_sync_outbox", "payment_code"
TO app_dentist;

GRANT SELECT, INSERT ON "Payment", "medical_alert_history", "audit_log" TO app_dentist;
GRANT SELECT ON "v_treatment_plan_balance", "v_patient_balance_lookup" TO app_dentist;
GRANT EXECUTE ON FUNCTION fn_record_payment, fn_get_patient_payments TO app_dentist;

-- app_informaticienne: clinical writer + plans + appointments + broadcasts (NO Payment/Cash/Expense/Totals)
GRANT SELECT ON "StaffUser", "security_policy", "role_permission", "ClinicAct", "clinic_closure", "payment_code" TO app_informaticienne;
GRANT SELECT, INSERT, UPDATE ON
  "Patient", "MedicalAlert", "TreatmentPlan", "treatment_plan_item",
  "Appointment", "WaitingQueueItem", "ClinicalSession",
  "TreatmentEstimate", "TreatmentEstimateVersion", "CareSheet",
  "Prescription", "ClinicBroadcast", "oralia_consent", "oralia_sync_outbox", "clinic_notification"
TO app_informaticienne;
GRANT SELECT, INSERT ON "medical_alert_history" TO app_informaticienne;
GRANT INSERT ON "audit_log", "login_attempt", "staff_session" TO app_informaticienne;
GRANT SELECT, UPDATE ON "staff_session" TO app_informaticienne;

-- app_receptionist: identity, queue, appointments, single-patient payments via view/fn ONLY (NO SELECT on Payment/ClinicalSession/MedicalAlert!)
GRANT SELECT ON "StaffUser", "security_policy", "role_permission", "clinic_closure", "ClinicBroadcast", "payment_code", "TreatmentPlan", "ClinicAct" TO app_receptionist;
GRANT SELECT, INSERT, UPDATE ON
  "Patient", "Appointment", "WaitingQueueItem", "oralia_consent", "oralia_sync_outbox", "clinic_notification"
TO app_receptionist;
GRANT SELECT, INSERT ON "PaymentCancellationRequest" TO app_receptionist;
GRANT INSERT, UPDATE ON "CashSession" TO app_receptionist;
GRANT SELECT ON "CashSession", "Receipt" TO app_receptionist;
GRANT INSERT ON "audit_log", "login_attempt", "staff_session" TO app_receptionist;
GRANT SELECT, UPDATE ON "staff_session" TO app_receptionist;
GRANT SELECT ON "v_patient_balance_lookup" TO app_receptionist;
GRANT EXECUTE ON FUNCTION fn_record_payment, fn_get_patient_payments TO app_receptionist;

-- app_assistant: chairside read-only on identity, schedule, queue, clinical records (NO financial totals or Payment)
GRANT SELECT ON
  "StaffUser", "security_policy", "role_permission", "clinic_closure", "ClinicBroadcast",
  "Patient", "MedicalAlert", "medical_alert_history", "Appointment", "WaitingQueueItem",
  "ClinicalSession", "Prescription", "ClinicAct"
TO app_assistant;
GRANT INSERT ON "audit_log", "login_attempt", "staff_session" TO app_assistant;
GRANT SELECT, UPDATE ON "staff_session" TO app_assistant;

-- 5. Row-Level Security (RLS)
ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_payment_dentist ON "Payment";
CREATE POLICY rls_payment_dentist ON "Payment"
  FOR ALL TO app_dentist
  USING (true)
  WITH CHECK (true);

ALTER TABLE "MedicalAlert" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_medical_alert_clinical ON "MedicalAlert";
CREATE POLICY rls_medical_alert_clinical ON "MedicalAlert"
  FOR ALL TO app_dentist, app_informaticienne, app_assistant
  USING (true)
  WITH CHECK (true);

ALTER TABLE "ClinicalSession" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_clinical_session_clinical ON "ClinicalSession";
CREATE POLICY rls_clinical_session_clinical ON "ClinicalSession"
  FOR ALL TO app_dentist, app_informaticienne, app_assistant
  USING (true)
  WITH CHECK (true);

ALTER TABLE "Prescription" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_prescription_clinical ON "Prescription";
CREATE POLICY rls_prescription_clinical ON "Prescription"
  FOR ALL TO app_dentist, app_informaticienne, app_assistant
  USING (true)
  WITH CHECK (true);

ALTER TABLE "audit_log" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_audit_log_select_dentist ON "audit_log";
CREATE POLICY rls_audit_log_select_dentist ON "audit_log"
  FOR SELECT TO app_dentist
  USING (true);
DROP POLICY IF EXISTS rls_audit_log_insert_all ON "audit_log";
CREATE POLICY rls_audit_log_insert_all ON "audit_log"
  FOR INSERT TO app_dentist, app_informaticienne, app_receptionist, app_assistant
  WITH CHECK (true);
