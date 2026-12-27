# Oralia DPMS — Data Dictionary

*Covers every table in `backend-setup/prisma/schema.prisma`, its PostgreSQL columns, types, business meaning, and role-based read access (`D` = Dentist, `I` = Informaticienne, `R` = Receptionist, `A` = Assistant, `P` = Patient own-data only).*

---

## 1. Staff, Security & Audit Tables

### `StaffUser`
| Column | Type | Meaning | Readable By |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (UUID PK) | Unique staff identifier | `D, I, R, A` (basic identity) |
| `fullName` | `TEXT` | Staff display name | `D, I, R, A` |
| `username` | `TEXT` (UNIQUE) | Login handle | `D, I, R, A` |
| `passwordHash` | `TEXT` | bcrypt hash (never returned by API) | Internal auth only |
| `role` | `StaffRole` | `DENTIST`, `INFORMATICIENNE`, `RECEPTIONIST`, `ASSISTANT` | `D, I, R, A` |
| `pcStation` | `TEXT` | Workstation label (`PC_1`, `PC_2`, etc.) | `D, I, R, A` |
| `isActive` | `BOOLEAN` | Account active flag (`false` = disabled) | `D` (full list), self |
| `can_view_totals` | `BOOLEAN` | DB-constrained (`role='DENTIST' OR can_view_totals=false`) | `D`, self |
| `failed_login_attempts` | `INTEGER` | Consecutive failed password counter | `D` |
| `locked_until` | `TIMESTAMP(3)` | Lockout expiration timestamp | `D` |
| `must_change_password` | `BOOLEAN` | Forces A3 first-login password change | `D`, self |
| `last_login_at` | `TIMESTAMP(3)` | Most recent successful sign-in | `D` |
| `password_changed_at` | `TIMESTAMP(3)` | Last password rotation timestamp | `D` |
| `createdAt` | `TIMESTAMP(3)` | Account creation timestamp | `D` |

### `staff_session`
| Column | Type | Meaning | Readable By |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (UUID PK) | Session ID embedded in JWT `sid` | `D`, session owner |
| `staff_user_id` | `TEXT` (FK -> `StaffUser`) | Staff owner (`RESTRICT`) | `D`, session owner |
| `refresh_token_hash` | `TEXT` (UNIQUE) | SHA-256 hash of refresh token | Internal auth only |
| `expires_at` | `TIMESTAMP(3)` | Refresh token expiry | Internal auth |
| `revoked_at` | `TIMESTAMP(3)` | Logout / password-change revocation timestamp | Internal auth |
| `ip_address`, `user_agent` | `TEXT` | Client metadata | `D` |
| `created_at` | `TIMESTAMP(3)` | Session creation time | `D` |

### `login_attempt`
| Column | Type | Meaning | Readable By |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (UUID PK) | Attempt ID | `D` |
| `staff_user_id` | `TEXT` (FK nullable) | Matched `StaffUser` if username exists | `D` |
| `username`, `station` | `TEXT` | Attempted username & station | `D` |
| `outcome` | `LoginOutcome` | `SUCCESS`, `FAILED`, `LOCKED` | `D` |
| `detail`, `ip_address` | `TEXT` | Reason and client IP | `D` |
| `created_at` | `TIMESTAMP(3)` | Attempt timestamp | `D` |

### `security_policy`, `role_permission`, `clinic_notification`
- **`security_policy`**: `id` (`'default'`), `idle_lock_minutes` (5), `max_failed_attempts` (5), `lock_duration_minutes` (15), `min_password_length` (12), `updated_by_id`, `updated_at`. Readable by all staff (`D, I, R, A`); writable by `D` only.
- **`role_permission`**: composite PK `(role, zone)`, `allowed`, `updated_by_id`, `updated_at`. Readable by `D, I, R, A`; writable by `D` only (R2 zones locked to `D`).
- **`clinic_notification`**: `id`, `target_role`, `target_user_id`, `title`, `body`, `type`, `is_read`, `created_at`. Readable by targeted role/user (`D, I, R, A`).

### `audit_log` (Append-Only via DB Trigger)
| Column | Type | Meaning | Readable By |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (UUID PK) | Audit entry ID | `D` (via RLS) |
| `actor_id`, `actor_role` | `TEXT` | Staff actor ID & role | `D` |
| `action` | `TEXT` | Action code (e.g. `PAYMENT_REVERSED`, `PATIENT_ARCHIVED`) | `D` |
| `object_type`, `object_id` | `TEXT` | Target entity & ID | `D` |
| `before_json`, `after_json` | `JSONB` | Before/after state snapshots | `D` |
| `ip_address`, `created_at` | `TEXT` / `TIMESTAMP(3)` | Client IP & immutable timestamp | `D` |

### `backup_log`
| Column | Type | Meaning | Readable By |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (UUID PK) | Backup run ID | `D` |
| `backup_type`, `status` | `TEXT`, `BackupStatus` | `MANUAL`/`SCHEDULED`/`PRE_PAPER_IMPORT`; `STARTED`/`COMPLETED`/`FAILED` | `D` |
| `file_path`, `size_bytes`, `checksum_sha256` | `TEXT`, `BIGINT`, `TEXT` | Archive location, size, SHA-256 integrity hash | `D` |
| `started_at`, `completed_at`, `triggered_by_id`, `notes` | Timestamps, FK, `TEXT` | Timing, triggering dentist, verification notes | `D` |

---

## 2. Patients & Anamnèse Tables

### `Patient`
| Column | Type | Meaning | Readable By |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` (UUID PK) | Internal patient ID | `D, I, R, A, P(own)` |
| `file_number` | `TEXT` (UNIQUE) | Sequential clinic file number (`P-0001`, `P-0024`, …) | `D, I, R, A, P(own)` |
| `surname`, `firstName` | `TEXT` | Patient family & given names | `D, I, R, A, P(own)` |
| `telephone`, `normalized_phone` | `TEXT` | Non-unique phone + normalized digits for duplicate matching | `D, I, R, A, P(own)` |
| `phone_shared` | `BOOLEAN` | Indicates shared family/household phone number | `D, I, R, A` |
| `date_of_birth`, `sex` | `DATE`, `PatientSex` | Demographics (`M`/`F`) | `D, I, R, A` |
| `address`, `commune` | `TEXT` | Address & commune (for demographics reporting) | `D, I, R, A` |
| `emergency_contact_name`, `emergency_contact_phone` | `TEXT` | Emergency contact details | `D, I, R, A` |
| `no_smartphone` | `BOOLEAN` | Flags patients without a smartphone (skip mobile push/outbox) | `D, I, R, A` |
| `isNewPatient`, `hasRiskAlert` | `BOOLEAN` | 40% new-patient target & Anamnèse risk badge | `D, I, R, A` |
| `fcmPushToken`, `appAccountActivated` | `TEXT`, `BOOLEAN` | Mobile push token & activation status | `D, I, R`, internal |
| `is_archived`, `archived_at`, `archived_by_id` | `BOOLEAN`, `TIMESTAMP`, `TEXT` | Soft-delete metadata (no hard delete) | `D` (active hidden for others) |

### `MedicalAlert` & `medical_alert_history`
| Column | Type | Meaning | Readable By |
| :--- | :--- | :--- | :--- |
| `id`, `patientId` / `patient_id` | `TEXT` | PK and patient FK (`RESTRICT`) | `D, I, A` (denied for `R` via RLS) |
| `hasHeartProblem` + `heart_controlled` | `BOOLEAN`, `BOOLEAN?` | Cardiac condition & whether controlled | `D, I, A` |
| `hasDiabetes` + `diabetes_controlled` | `BOOLEAN`, `BOOLEAN?` | Diabetes & whether controlled | `D, I, A` |
| `hasHighBloodPressure` + `hypertension_controlled` | `BOOLEAN`, `BOOLEAN?` | Hypertension & whether controlled | `D, I, A` |
| `allergies` + `allergies_controlled` | `TEXT[]`, `BOOLEAN?` | Structured list of allergies (e.g. `['Pénicilline']`) | `D, I, A` |
| `has_anticoagulants` + `anticoagulants_controlled` | `BOOLEAN`, `BOOLEAN?` | Anticoagulant therapy & control flag | `D, I, A` |
| `is_pregnant` + `pregnancy_controlled` | `BOOLEAN`, `BOOLEAN?` | Pregnancy status & clearance | `D, I, A` |
| `otherConditions` + `other_controlled` | `TEXT?`, `BOOLEAN?` | Other conditions & control flag | `D, I, A` |
| `isTreatmentSuspended`, `suspensionReason`, `suspended_by_id`, `suspended_at` | `BOOLEAN`, `TEXT?`, `TEXT?`, `TIMESTAMP?` | Treatment suspension decision & actor/time | `D, I, A` |
| `enteredById` / `recorded_by_id`, `change_note`, `recorded_at` | `TEXT`, `TEXT?`, `TIMESTAMP` | History row author, note, immutable timestamp | `D, I, A` |

---

## 3. Clinical, Treatment & Scheduling Tables

### `TreatmentPlan` & `treatment_plan_item`
- **`TreatmentPlan`**: `id`, `patientId` (`RESTRICT`), `workCategory`, `oralProposalNotes`, `progressSummary`, `sessions_planned`, `sessions_done`, `totalPriceDA`, legacy deprecated (`totalPaidDA`, `remainingBalanceDA`), `isCompleted`, `is_archived`, `archived_at`, `archived_by_id`, `startDate`, `updatedAt`. Readable by `D, I, R(via view), P(own)` — hidden from `A` prices.
- **`treatment_plan_item`**: `id`, `treatment_plan_id` (`RESTRICT`), `clinic_act_id`, `act_name`, `tooth_fdi` (FDI CHECK 11–48, 51–85), `price_da`, `status` (`PLANNED`/`IN_PROGRESS`/`COMPLETED`/`CANCELLED`), `sort_order`. Readable by `D, I` (prices hidden from `A`).

### `ClinicalSession` & `Prescription`
- **`ClinicalSession`**: `id`, `patientId` (`RESTRICT`), `treatmentPlanId`, `sessionDate` (`DESC` index), `workPerformed`, `tooth_fdi` (FDI CHECK), `progressNotes`, `postOpInstructions`, `nextSessionDateFixed`, `recordedById`, `is_archived`, `archived_at`, `archived_by_id`. Readable by `D, I, A, P(own)` — **denied to `R` via API & RLS**.
- **`Prescription`**: `id`, `patientId` (`RESTRICT`), `clinicalSessionId`, `issuedDate`, `medicationsJson`, `careInstructions`, `is_archived`, `archived_at`, `archived_by_id`. Readable by `D, I, A, P(own)` — **denied to `R` via RLS**.

### `Appointment`, `clinic_closure`, `WaitingQueueItem`
- **`Appointment`**: `id`, `patientId` (`RESTRICT`), `treatmentPlanId`, `appointmentDate`, `shift`, `exactSlotTime`, `is_emergency`, `isNewPatientSlot`, `progressNote`, `status`, `cancel_reason`, `cancelled_by_id`, `rescheduled_from_id`, `reminder24hSent`, `is_archived`, `archived_at`, `archived_by_id`, `createdAt`. Partial unique index `Appointment_active_slot_unique` enforces no double-booking for active non-emergency slots. Readable by `D, I, R, A, P(own)`.
- **`clinic_closure`**: `id`, `closure_type` (`WEEKLY_RULE`/`ONE_OFF_LEAVE`/`PUBLIC_HOLIDAY`), `day_of_week`, `start_date`, `end_date`, `reason`, `is_active`, `created_by_id`, `created_at`. Readable by `D, I, R, A` and public schedule validator.
- **`WaitingQueueItem`**: `id`, `queueDate`, `patientId` (`RESTRICT`), `appointmentId`, `queuePosition`, `isEmergency`, `isNewPatientPriority`, `status`, `estimatedDurationMins`, `estimatedStartTime`, `checkedInAt`, `calledBackAt`, `enteredChairAt`, `completedAt`, `is_archived`. Readable by `D, I, R, A` (and `P(own)` privacy-filtered via `/queue/my-status`).

---

## 4. Finance, Payments, Estimates & Views

### `Payment` (Append-Only Ledger), `payment_code`, `Receipt`, `PaymentCancellationRequest`
- **`Payment`**: `id`, `patientId` (`RESTRICT`), `treatmentPlanId` (`RESTRICT`), `clinicalSessionId`, `amountPaidDA`, `codedNote`, `paymentMethod`, `paymentDate`, `recordedById`, `idempotencyKey`, `reversalOfId`, `reversal_reason`, `requested_by_id`, `approved_by_id`, `approved_at`. **Direct `SELECT`/`SUM` readable by `D` only (via GRANT + RLS); `R` accesses single-patient history via `fn_get_patient_payments()` and `v_patient_balance_lookup` only.**
- **`payment_code`**: `code` (`V1=1000`, `V2=2000`, `V5=5000`, `V10=10000`, `V40=40000`), `amount_da`, `label`, `is_active`. Readable by `D, I, R`.
- **`Receipt`**: `id`, `number`, `paymentId` (`RESTRICT`), `snapshot` (`JSONB`), `issuedAt`. Readable by `D` (archive) and `R` (receipt lookup).
- **`PaymentCancellationRequest`**: `id`, `paymentId`, `requestedById`, `reason`, `status`, `reviewedById`, `reviewReason`, `reversalId`, `createdAt`, `reviewedAt`. Partial unique index `PaymentCancellationRequest_one_active_per_payment`. Readable by `D, R`.

### Views: `v_treatment_plan_balance` & `v_patient_balance_lookup`
- **`v_treatment_plan_balance`**: Derives `grossPaidDA`, `reversedDA`, `totalPaidDA`, and `remainingBalanceDA = totalPriceDA - SUM(amountPaidDA)`. Readable by `D` only.
- **`v_patient_balance_lookup`**: Security-barrier view wrapping `v_treatment_plan_balance` filtered by `app.current_patient_id` for `R`, or unfiltered for `D`.

### `CashSession`, `Expense`, `ClinicAct`, `TreatmentEstimate`, `TreatmentEstimateVersion`, `CareSheet`
- **`CashSession`**, **`Expense`**: `D` only (except `R` may submit declared cash count on `CashSession`).
- **`ClinicAct`**, **`TreatmentEstimate`**, **`TreatmentEstimateVersion`**, **`CareSheet`**: `D, I` (and `R` read on `ClinicAct`).

---

## 5. Oralia Mobile Broadcasts, Consent & Sync Outbox

- **`ClinicBroadcast`**: `id`, `type` (`BroadcastType` enum: `Congés annuels`, `Fermeture exceptionnelle`, `Horaires spéciaux`, `Conseil santé`, `FAQ`), `title`, `content`, `holidayStartDate`, `holidayEndDate`, `blocks_agenda`, `isPinnedOnMobile`, `created_by_id`, `createdAt`. Public read.
- **`oralia_consent`**: `id`, `patient_id` (`RESTRICT`), `accepted`, `consented_at`, `recorded_by_id`, `withdrawn_at`, `notes`. Readable by `D, I, R`.
- **`oralia_sync_outbox`**: `id`, `appointment_token` (opaque SHA-256 token), `queue_item_id`, `patients_ahead`, `estimated_wait_mins`, `call_flag`, `status`, `created_at`, `dispatched_at`. Contains **no PII or medical data**. Readable by `D, I, R` / sync worker.
