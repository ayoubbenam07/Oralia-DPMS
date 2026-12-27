# Oralia DPMS — Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    StaffUser ||--o{ StaffSession : "owns"
    StaffUser ||--o{ LoginAttempt : "logs"
    StaffUser ||--o{ AuditLog : "performs"
    StaffUser ||--o{ BackupLog : "triggers"
    StaffUser ||--o{ MedicalAlert : "enters/suspends"
    StaffUser ||--o{ MedicalAlertHistory : "records"
    StaffUser ||--o{ ClinicalSession : "records"
    StaffUser ||--o{ Payment : "records/approves"
    StaffUser ||--o{ PaymentCancellationRequest : "requests/reviews"
    StaffUser ||--o{ ClinicClosure : "creates"
    StaffUser ||--o{ ClinicBroadcast : "publishes"
    StaffUser ||--o{ OraliaConsent : "records"
    StaffUser ||--o{ CashSession : "declares/closes"
    StaffUser ||--o{ Expense : "records/voids"
    StaffUser ||--o{ TreatmentEstimate : "authors"
    StaffUser ||--o{ CareSheet : "prepares"

    Patient ||--o| MedicalAlert : "has anamnese"
    Patient ||--o{ MedicalAlertHistory : "has alert history"
    Patient ||--o{ TreatmentPlan : "agrees to"
    Patient ||--o{ Appointment : "schedules"
    Patient ||--o{ WaitingQueueItem : "joins queue"
    Patient ||--o{ ClinicalSession : "attends"
    Patient ||--o{ Payment : "pays"
    Patient ||--o{ Prescription : "receives"
    Patient ||--o{ TreatmentEstimate : "receives quote"
    Patient ||--o{ CareSheet : "has sheet"
    Patient ||--o{ OraliaConsent : "signs consent"

    MedicalAlert ||--o{ MedicalAlertHistory : "snapshots"

    TreatmentPlan ||--o{ TreatmentPlanItem : "contains acts"
    ClinicAct ||--o{ TreatmentPlanItem : "catalogues"
    TreatmentPlan ||--o{ ClinicalSession : "tracks visits"
    TreatmentPlan ||--o{ Payment : "receives instalments"
    TreatmentPlan ||--o{ Appointment : "scheduled for"

    Appointment ||--o| WaitingQueueItem : "checks into"
    Appointment ||--o{ Appointment : "rescheduled from"

    WaitingQueueItem ||--o{ OraliaSyncOutbox : "emits minimal sync"

    ClinicalSession ||--o{ Prescription : "issues"
    ClinicalSession ||--o{ Payment : "linked payment"

    Payment ||--o| Receipt : "issues snapshot"
    Payment ||--o{ PaymentCancellationRequest : "disputed by"
    Payment ||--o| Payment : "reversed by"

    CashSession ||--o{ Expense : "tracks expenses"
    Expense ||--o| Expense : "replaces"

    TreatmentEstimate ||--o{ TreatmentEstimateVersion : "versioned by"

    StaffUser {
        uuid id PK
        string username UK
        enum role
        boolean can_view_totals
        int failed_login_attempts
        datetime locked_until
        boolean must_change_password
    }

    Patient {
        uuid id PK
        string file_number UK
        string surname
        string firstName
        string telephone
        string normalized_phone
        boolean phone_shared
        date date_of_birth
        enum sex
        string commune
        boolean no_smartphone
        boolean is_archived
    }

    TreatmentPlan {
        uuid id PK
        uuid patientId FK
        enum workCategory
        int totalPriceDA
        int sessions_planned
        int sessions_done
        boolean is_archived
    }

    TreatmentPlanItem {
        uuid id PK
        uuid treatment_plan_id FK
        string act_name
        int tooth_fdi
        int price_da
        enum status
    }

    Payment {
        uuid id PK
        uuid patientId FK
        uuid treatmentPlanId FK
        int amountPaidDA
        string codedNote
        uuid reversalOfId FK
        string reversal_reason
        uuid approved_by_id FK
    }

    PaymentCode {
        string code PK
        int amount_da
    }

    ClinicClosure {
        uuid id PK
        enum closure_type
        int day_of_week
        date start_date
        date end_date
        string reason
    }

    OraliaSyncOutbox {
        uuid id PK
        string appointment_token
        int patients_ahead
        int estimated_wait_mins
        boolean call_flag
        string status
    }
```
