# Paper Records Migration Plan (`Fiches Papier` -> Oralia DPMS)

*Purpose: Safely digitize existing paper patient fiches, historical sessions, treatment plans, and historical instalment payments into Oralia DPMS without polluting current-day cash sessions or violating clinic validation rules.*

---

## 1. Guiding Principles

1. **Historical Past Dates Allowed:** Unlike live appointments (which reject closed days or past dates for absence), paper-fiche imports MUST accept free historical `sessionDate`, `startDate`, and `paymentDate` values (e.g. `2024-03-14`, `2026-05-12`).
2. **Explicit Provenance (`source = "fiche papier"`):** Every imported record carries provenance metadata in `audit_log` (`action = 'PAPER_RECORD_IMPORTED'`, `after_json.source = 'fiche papier'`, `after_json.paperFicheRef`), and clinical/treatment notes prefix `[Source: fiche papier]` when imported in batch.
3. **Zero Interference with Live Cash Close:** Historical payments imported with `paymentDate < goLiveDate` are excluded from today's `CashSession` variance calculation (because `cashflow` filters by `occurrenceDate` / `paymentDate` of the session day), while still feeding `v_treatment_plan_balance` so remaining patient debt is accurate on day 1.
4. **No Duplicate Patients:** Every row passes through `normalizePhone()` + duplicate detection (`same normalized_phone` OR `same surname + firstName + date_of_birth`) before creating a new `Patient` row. Shared family phones set `phone_shared = true`.

---

## 2. Staging Template & Field Validation

Clinic staff (Informaticienne + Receptionist) fill a structured CSV/XLSX import sheet validated by a Zod/Node dry-run script before database commit:

| Column | Required | Validation Rule | Target Table / Column |
| :--- | :--- | :--- | :--- |
| `paper_file_number` | Optional | Mapped or preserved; if omitted, `P-XXXX` generated sequentially | `Patient.file_number` |
| `surname`, `first_name` | Yes | Non-empty trimmed text | `Patient.surname`, `Patient.firstName` |
| `telephone` | Yes | Cleaned via `normalizePhone()`; shared allowed (`phone_shared`) | `Patient.telephone`, `Patient.normalized_phone` |
| `date_of_birth`, `sex`, `commune` | Recommended | `YYYY-MM-DD <= today`, `sex IN ('M','F')` | `Patient.date_of_birth`, `sex`, `commune` |
| `allergies`, `has_heart_problem`, `has_diabetes`, `has_hypertension`, `is_suspended` | Recommended | Booleans + semicolon-separated allergies; appends initial row to `medical_alert_history` | `MedicalAlert` + `medical_alert_history` |
| `work_category`, `total_price_da` | If active/unpaid plan | Must match `WorkCategory` enum; integer `> 0` | `TreatmentPlan` |
| `tooth_fdi` | Optional | Validated FDI code (`11–18`, `21–28`, `31–38`, `41–48`, `51–55`, `61–65`, `71–75`, `81–85`) | `TreatmentPlanItem.tooth_fdi` / `ClinicalSession.tooth_fdi` |
| `session_date`, `progress_notes` | Per historical visit | Free past ISO date `<= today`; non-empty notes | `ClinicalSession` |
| `payment_date`, `amount_paid_da`, `coded_note` | Per historical payment | Free past ISO date `<= today`; `amount_paid_da > 0`; cumulative payments `<= total_price_da` | `Payment` (with `source: "fiche papier"` in `audit_log`) |

---

## 3. Execution Workflow (Dry-Run -> Review -> Atomic Import -> Verification)

1. **Pre-Import Backup:** Trigger a `pg_dump` and record it in `backup_log` (`backup_type = 'PRE_PAPER_IMPORT'`).
2. **Dry-Run (`--dry-run`):** Validate all rows against Zod + FDI + duplicate rules; emit a review report listing:
   - Validation errors (must be 0 before commit)
   - Potential duplicate patients (resolved by Informaticienne: merge vs. `phone_shared = true`)
   - Computed remaining balance per patient (`total_price_da - sum(amount_paid_da)`)
3. **Dentist Sign-Off & Atomic Import:** Run the import in batches inside transactions as `app_dentist` (or migration owner), setting `Patient.isNewPatient = false` for patients who already have historical sessions.
4. **Post-Import Reconciliation:** Spot-check 10 random paper fiches against `GET /api/v1/patients/:id` and `v_treatment_plan_balance` to confirm 100% match on Anamnèse alerts, latest-first session dates, and remaining DA balances.
