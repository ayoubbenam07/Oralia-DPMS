# 🦷 Oralia Dental Clinic — API Documentation

**Live Production Base URL:**
👉 **`https://oralia-dpms-backend.vercel.app/api/v1`**

**Endpoints Overview:**
- **Production Root:** `https://oralia-dpms-backend.vercel.app/`
- **Health Check:** `https://oralia-dpms-backend.vercel.app/api/health`
- **Local Development Base URL:** `http://localhost:5001/api/v1`

---

## 📑 Table of Contents

1. [Authentication & Authorization](#1-authentication--authorization)
2. [Default Seed Credentials](#2-default-seed-credentials)
3. [Authentication Endpoints (`/auth`)](#3-authentication-endpoints-auth)
4. [Patients & Anamnèse (`/patients`)](#4-patients--anamnèse-patients)
5. [Treatment Plans (`/treatments`)](#5-treatment-plans-treatments)
6. [Appointments & Quota Scheduler (`/appointments`)](#6-appointments--quota-scheduler-appointments)
7. [Live Waiting Room Queue (`/queue`)](#7-live-waiting-room-queue-queue)
8. [Clinical Sessions (`/sessions`)](#8-clinical-sessions-sessions)
9. [Payments & Financial Vault (`/payments`)](#9-payments--financial-vault-payments)
10. [Prescriptions / Ordonnances (`/prescriptions`)](#10-prescriptions--ordonnances-prescriptions)
11. [Clinic Broadcasts & Holidays (`/broadcasts`)](#11-clinic-broadcasts--holidays-broadcasts)
12. [Clinic Analytics & KPIs (`/analytics`)](#12-clinic-analytics--kpis-analytics)
13. [Socket.io Real-Time Events](#13-socketio-real-time-events)
14. [Error Response Format](#14-error-response-format)
15. [Firebase Cloud Messaging (FCM Push Notifications)](#15-firebase-cloud-messaging-fcm-push-notifications)
16. [Automated 24h Reminder Cron](#16-automated-24h-reminder-cron)

---

## 1. Authentication & Authorization

All protected endpoints require a JWT Bearer token in the `Authorization` header:

```http
Authorization: Bearer <YOUR_JWT_TOKEN>
```

### Roles & Access Matrix (C1 Clinical Rules)

| Role | Description | Permissions |
| :--- | :--- | :--- |
| `DENTIST` | Clinic Owner / Admin | Full access, including **exclusive access to total financial revenue summaries**. |
| `INFORMATICIENNE` | PC 1 (Medical records writer) | Writes clinical history, treatment plans, medical alerts, appointments, sessions. |
| `RECEPTIONIST` | PC 2 (Front desk) | Manages live queue, welcomes patients, collects cash instalments (cannot view total clinic revenue). |
| `ASSISTANT` | Chairside assistant | Read-only access to schedule and patient files. |
| `PATIENT` | Mobile App user | Privacy-filtered access to own appointments, own prescriptions, and live queue status. |

---

## 2. Default Seed Credentials

All seed accounts share the default password: **`Oralia2026!`**

| Role | Username | Password | Notes |
| :--- | :--- | :--- | :--- |
| `DENTIST` | `dentist` | `Oralia2026!` | Dr. Amine Benali (Exclusive access to financials) |
| `INFORMATICIENNE` | `informaticienne` | `Oralia2026!` | Sarah (PC 1) |
| `RECEPTIONIST` | `receptionist` | `Oralia2026!` | Yasmine (PC 2) |
| `ASSISTANT` | `assistant` | `Oralia2026!` | Fatima |

---

## 3. Authentication Endpoints (`/auth`)

### 3.1 Staff Login
Logs in a clinic staff member.

- **URL:** `POST /auth/staff/login`
- **Auth:** Public
- **Request Body:**
  ```json
  {
    "username": "dentist",
    "password": "Oralia2026!"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "token": "eyJhbGciOi...",
    "user": {
      "id": "uuid-here",
      "fullName": "Dr. Amine Benali",
      "username": "dentist",
      "role": "DENTIST",
      "pcStation": "CABINET_DENTIST"
    }
  }
  ```

---

### 3.2 Patient Login (Mobile App)
Phone-based login. If the patient does not exist, an account is automatically created with `isNewPatient: true`.

- **URL:** `POST /auth/patient/login`
- **Auth:** Public
- **Request Body:**
  ```json
  {
    "surname": "Benali",
    "firstName": "Karim",
    "telephone": "0555123456"
  }
  ```
- **Response (200 OK or 201 Created):**
  ```json
  {
    "token": "eyJhbGciOi...",
    "patient": {
      "id": "uuid-here",
      "surname": "Benali",
      "firstName": "Karim",
      "telephone": "0555123456",
      "isNewPatient": true
    },
    "isNewlyCreated": true
  }
  ```

---

### 3.3 Register FCM Push Token
Saves the patient's device token for queue callbacks and appointment reminders.

- **URL:** `PATCH /auth/patient/fcm-token`
- **Auth:** `PATIENT`
- **Request Body:**
  ```json
  {
    "fcmToken": "fcm_device_token_string_here_min_10_chars"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "message": "FCM push token updated successfully",
    "fcmToken": "fcm_device_token..."
  }
  ```

---

## 4. Patients & Anamnèse (`/patients`)

### 4.1 Search Patients
- **URL:** `GET /patients?search=Karim&isNewPatient=true&page=1&limit=20`
- **Auth:** All Staff (`DENTIST`, `INFORMATICIENNE`, `RECEPTIONIST`, `ASSISTANT`)
- **Query Params:**
  - `search` *(optional)*: Search by first name, surname, or telephone
  - `isNewPatient` *(optional)*: `true` | `false`
  - `hasRiskAlert` *(optional)*: `true` | `false`
- **Response (200 OK):**
  ```json
  {
    "patients": [
      {
        "id": "uuid",
        "surname": "Benali",
        "firstName": "Karim",
        "telephone": "0555123456",
        "isNewPatient": true,
        "hasRiskAlert": false
      }
    ],
    "total": 1,
    "page": 1,
    "totalPages": 1
  }
  ```

---

### 4.2 Register New Patient
- **URL:** `POST /patients`
- **Auth:** `DENTIST`, `INFORMATICIENNE`, `RECEPTIONIST`
- **Request Body:**
  ```json
  {
    "surname": "Mansouri",
    "firstName": "Nadia",
    "telephone": "0661987654",
    "isNewPatient": true
  }
  ```
- **Response (201 Created):** Returns created patient object.

---

### 4.3 Get Patient Full Profile (Strict DESC Clinical History)
- **URL:** `GET /patients/:id`
- **Auth:** All Staff
- **Response (200 OK):** Returns full profile with:
  - Active and past `treatmentPlans`
  - `medicalAlert` (Anamnèse)
  - `clinicalSessions` sorted **newest session first** (`sessionDate DESC`)
  - Upcoming `appointments`

---

### 4.4 Update Medical Alerts (L'Anamnèse - Patients à Risque)
- **URL:** `PUT /patients/:id/medical-alert`
- **Auth:** `DENTIST`, `INFORMATICIENNE`
- **Request Body:**
  ```json
  {
    "hasHeartProblem": true,
    "hasDiabetes": false,
    "hasHighBloodPressure": true,
    "otherConditions": "Allergie à la pénicilline",
    "isTreatmentSuspended": true,
    "suspensionReason": "Tension non stabilisée, avis cardiologue requis"
  }
  ```
- **Response (200 OK):** Returns updated `MedicalAlert` record. Automatically marks `Patient.hasRiskAlert = true`.

---

## 5. Treatment Plans (`/treatments`)

### 5.1 Create Treatment Plan
Records agreed treatment and price in Algerian Dinars (DA). `remainingBalanceDA` is initialized to `totalPriceDA`.

- **URL:** `POST /treatments`
- **Auth:** `DENTIST`, `INFORMATICIENNE`
- **Request Body:**
  ```json
  {
    "patientId": "uuid-of-patient",
    "workCategory": "IMPLANTS",
    "totalPriceDA": 80000,
    "oralProposalNotes": "Patient a accepté 2 implants au lieu d'une prothèse amovible"
  }
  ```
- **Categories:** `SOINS_CONSERVATEURS`, `ORTHOPEDIE_DENTO_FACIALE`, `IMPLANTS`, `CHIRURGIE`, `PARODONTOLOGIE`, `PROTHESE_FIXE`, `PROTHESE_AMOVIBLE`, `BLANCHIMENT`, `TRAITEMENT_MEDICAMENTEUX`
- **Response (201 Created):** Returns created plan with `remainingBalanceDA: 80000` and `totalPaidDA: 0`.

---

### 5.2 Get Patient's Treatment Plans
- **URL:** `GET /treatments/patient/:patientId`
- **Auth:** All Staff OR the Patient themselves
- **Response (200 OK):**
  ```json
  [
    {
      "id": "uuid",
      "workCategory": "IMPLANTS",
      "totalPriceDA": 80000,
      "totalPaidDA": 40000,
      "remainingBalanceDA": 40000,
      "isCompleted": false,
      "startDate": "2026-11-23T20:00:00.000Z"
    }
  ]
  ```

---

### 5.3 Update Treatment Progress
- **URL:** `PATCH /treatments/:id`
- **Auth:** `DENTIST`, `INFORMATICIENNE`
- **Request Body:**
  ```json
  {
    "progressSummary": "Séance 2 sur 4 terminée",
    "isCompleted": false
  }
  ```

---

## 6. Appointments & Quota Scheduler (`/appointments`)

### 6.1 View Schedule by Date
- **URL:** `GET /appointments?date=2026-11-24`
- **Auth:** All Staff
- **Response (200 OK):** Splits visits into `morning` (4h complex procedures & new patients) and `afternoon` (3h follow-ups).
  ```json
  {
    "date": "2026-11-24",
    "totalCount": 12,
    "morning": [ ... ],
    "afternoon": [ ... ]
  }
  ```

---

### 6.2 Monitor 40% New-Patient Quota Target
- **URL:** `GET /appointments/quota-status?date=2026-11-24`
- **Auth:** All Staff
- **Response (200 OK):**
  ```json
  {
    "date": "2026-11-24",
    "newPatients": 5,
    "existingPatients": 7,
    "total": 12,
    "newPatientPercentage": 41.7,
    "target": 40,
    "targetReached": true
  }
  ```

---

### 6.3 Staff Booking (Dictated by Dentist)
Enforces calendar rules: rejects Fridays, Sundays, 4-week holidays, and double-bookings.

- **URL:** `POST /appointments/staff`
- **Auth:** `DENTIST`, `INFORMATICIENNE`, `RECEPTIONIST`
- **Request Body:**
  ```json
  {
    "patientId": "uuid-patient",
    "treatmentPlanId": "uuid-plan",
    "appointmentDate": "2026-11-24",
    "shift": "MORNING_4H",
    "exactSlotTime": "2026-11-24T09:30:00.000Z",
    "isNewPatientSlot": false,
    "progressNote": "Pose de la couronne"
  }
  ```
- **Error Examples:**
  - `400`: *"Cannot book on Friday (weekly holiday)"*
  - `400`: *"This time slot is already booked (no double-booking allowed)"*

---

### 6.4 Public Web / New Patient Booking
- **URL:** `POST /appointments/new-patient`
- **Auth:** Public
- **Request Body:**
  ```json
  {
    "surname": "Boudiaf",
    "firstName": "Yacine",
    "telephone": "0770112233",
    "appointmentDate": "2026-11-25",
    "shift": "MORNING_4H"
  }
  ```
- **Response (201 Created):** Creates patient if new, tags `isNewPatientSlot: true`, emits `appointment:new_web_booking` via Socket.io.

---

### 6.5 Confirm Attendance (Anti-No-Show)
- **URL:** `PATCH /appointments/:id/confirm`
- **Auth:** `PATIENT` (own appointment)
- **Response (200 OK):** Changes appointment status to `PATIENT_CONFIRMED`.

---

### 6.6 View My Appointments
- **URL:** `GET /appointments/my`
- **Auth:** `PATIENT`
- **Response (200 OK):** Returns the authenticated patient's appointments sorted by `appointmentDate` descending (`[]` when none exist). Each item includes:
  - `id`, `appointmentDate`, `shift`, `status`, `progressNote`, `isNewPatientSlot`
  - `treatmentPlan` (nullable): `{ id, workCategory, startDate, isCompleted }`
  ```json
  [
    {
      "id": "uuid-appointment",
      "appointmentDate": "2026-12-15T00:00:00.000Z",
      "shift": "MORNING_4H",
      "status": "BOOKED",
      "progressNote": "Pose de la couronne",
      "isNewPatientSlot": false,
      "treatmentPlan": {
        "id": "uuid-plan",
        "workCategory": "PROTHESE_FIXE",
        "startDate": "2026-12-12T00:00:00.000Z",
        "isCompleted": false
      }
    }
  ]
  ```
- **Error Examples:**
  - `401`: Missing or invalid token
  - `403`: Non-patient token (e.g., staff role)

---

### 6.7 Report Absence
Reuses the existing `CANCELLED` status (`"Cancelled or postponed"`) so no database migration is required.

- **URL:** `PATCH /appointments/:id/absence`
- **Auth:** `PATIENT` (own appointment)
- **Response (200 OK):** Sets appointment `status` to `CANCELLED` and returns the updated appointment.
- **Error Examples:**
  - `400`: *"This appointment can no longer be cancelled"* (status is not `BOOKED` or `PATIENT_CONFIRMED`)
  - `400`: *"This appointment is in the past"* (`appointmentDate` is before today at midnight)
  - `401`: Missing or invalid token
  - `403`: *"This appointment does not belong to you"* or non-patient token
  - `404`: *"Appointment not found"*

---

## 7. Live Waiting Room Queue (`/queue`)

### 7.1 Today's Queue List
- **URL:** `GET /queue/today`
- **Auth:** All Staff
- **Response (200 OK):** Returns ordered queue by `queuePosition ASC`.

---

### 7.2 Patient Privacy View (C8 Mobile Live Sync)
Never exposes other patients' names or total clinic headcount.

- **URL:** `GET /queue/my-status`
- **Auth:** `PATIENT`
- **Response (200 OK):**
  ```json
  {
    "in_queue": true,
    "patients_before_you": 2,
    "estimated_wait_minutes": 36,
    "status": "WAITING_IN_CLINIC",
    "queuePosition": 3
  }
  ```

---

### 7.3 Patient Check-In
- **URL:** `POST /queue/check-in`
- **Auth:** `RECEPTIONIST`, `INFORMATICIENNE`, `DENTIST`
- **Request Body:**
  ```json
  {
    "patientId": "uuid-patient",
    "appointmentId": "uuid-appointment",
    "isEmergency": false,
    "estimatedDurationMins": 18
  }
  ```

---

### 7.4 Emergency Insertion (C4 Immediate Jump to Position 1)
Inserts an emergency patient directly at position 1, shifts all waiting patients down, recalculates +18 min estimates, and emits live Socket.io updates.

- **URL:** `POST /queue/emergency`
- **Auth:** `RECEPTIONIST`, `INFORMATICIENNE`, `DENTIST`
- **Request Body:** Same as check-in with `"isEmergency": true`.

---

### 7.5 Stepped Out
- **URL:** `PATCH /queue/:id/step-out`
- **Auth:** `PATIENT` or `RECEPTIONIST`
- **Effect:** Sets status to `STEPPED_OUT` while maintaining position in queue.

---

### 7.6 Call Patient Back (C9 Push Notification)
Receptionist triggers instant push callback to return to waiting room.

- **URL:** `POST /queue/:id/callback`
- **Auth:** `RECEPTIONIST`, `DENTIST`
- **Response (200 OK):** Sets status to `CALLED_BACK`, logs `calledBackAt`, sends high-priority FCM notification, and emits `queue:callback_alert`.

---

### 7.7 Move to Chair / Complete Visit
- **URL:** `PATCH /queue/:id/status`
- **Auth:** All Staff
- **Request Body:**
  ```json
  {
    "status": "IN_CHAIR" // or "DONE"
  }
  ```
- **Effect:** Automatically decrements `patients_before_you` for all waiting patients.

---

## 8. Clinical Sessions (`/sessions`)

### 8.1 Log Completed Chairside Session
- **URL:** `POST /sessions`
- **Auth:** `DENTIST`, `INFORMATICIENNE`
- **Request Body:**
  ```json
  {
    "patientId": "uuid-patient",
    "treatmentPlanId": "uuid-plan",
    "workPerformed": "SOINS_CONSERVATEURS",
    "progressNotes": "Nettoyage carie dent 16, pose composite teinté A2",
    "postOpInstructions": "Éviter les boissons très chaudes ou froides pendant 24h",
    "nextSessionDateFixed": "2026-12-05"
  }
  ```
- **Effect:** Automatically flips `isNewPatient = false` after 1st session.

---

### 8.2 Get Patient's Sessions (Strictly Newest-First)
- **URL:** `GET /sessions/patient/:patientId`
- **Auth:** All Staff OR Patient (own)
- **Response (200 OK):** Returns all sessions strictly ordered by `sessionDate DESC`.

---

## 9. Payments & Financial Vault (`/payments`)

### 9.1 Record Cash Instalment & Coded Notes
Supports shorthand codes (`V1` = 1,000 DA, `V5` = 5,000 DA). Accepts an optional `Idempotency-Key` header. The transaction rejects amounts above the current remaining balance, permits cash only, and stores an immutable receipt snapshot.

- **URL:** `POST /payments`
- **Auth:** `RECEPTIONIST`, `DENTIST`
- **Response:** payment, receipt, and updated plan balance.
- **Request Body Example with Coded Note:**
  ```json
  {
    "patientId": "uuid-patient",
    "treatmentPlanId": "uuid-plan",
    "codedNote": "V5",
    "paymentMethod": "CASH"
  }
  ```
  *(Translates automatically to `amountPaidDA: 5000`)*
- **Request Body Example with Direct Amount:**
  ```json
  {
    "patientId": "uuid-patient",
    "treatmentPlanId": "uuid-plan",
    "amountPaidDA": 10000,
    "paymentMethod": "CASH"
  }
  ```

---

### 9.2 Receipt Snapshot
- **URL:** `GET /payments/:paymentId/receipt`
- **Auth:** `RECEPTIONIST`, `DENTIST`
- Reprints return the stored receipt number and snapshot created when the payment was posted.

### 9.3 Cancellation Request and Review
- **URL:** `POST /payments/:paymentId/cancellation-requests` (`RECEPTIONIST`, reason required)
- **URL:** `PATCH /payments/cancellation-requests/:requestId` (`DENTIST`, status `APPROVED` or `REJECTED`, review reason required)
- Approval records a separate negative counter-payment and restores the plan balance. The original payment remains unchanged.

### 9.4 Patient Payment History
- **URL:** `GET /payments/patient/:patientId`
- **Auth:** `RECEPTIONIST`, `DENTIST`
- **Response (200 OK):**
  ```json
  {
    "summary": {
      "totalAgreedDA": 80000,
      "totalPaidDA": 35000,
      "totalRemainingDA": 45000
    },
    "payments": [ ... ]
  }
  ```

---

### 9.5 🔒 Dentist-Only Financial Vault (Strict C1 RBAC)
Restricted exclusively to `DENTIST`. All nurses and receptionists receive `403 Forbidden`.

- **URL:** `GET /payments/totals?period=daily`
- **Auth:** `DENTIST` ONLY
- **Query Params:** `period=daily` | `weekly` | `monthly`
- **Response (200 OK):**
  ```json
  {
    "period": "daily",
    "range": {
      "startDate": "2026-11-23T00:00:00.000Z",
      "endDate": "2026-11-23T23:59:59.999Z"
    },
    "totals": {
      "totalCollectedDA": 45000,
      "cashTotalDA": 45000,
      "baridiMobTotalDA": 0,
      "paymentCount": 7,
      "clinicWideUnpaidDA": 320000,
      "activePlansCount": 14
    }
  }
  ```

---

- `GET /payments/vault` — Dentist only; current-day net collections, clinic receivables total, and month-by-month current-year ledger trend.
- `GET /payments/receivables` — Dentist only; current outstanding plan balances grouped into the approved 0–30, 31–60, 61–90, and over-90-day bands. Age uses the treatment-plan start date.

## G7–G8. Cash Close and Expenses (`/cashflow`)

- `POST /cashflow/count` — Receptionist only; body `{ "sessionDate": "YYYY-MM-DD", "countedAmountDA": 45000 }`. Returns only an acknowledgement and timestamp.
- `GET /cashflow/close?sessionDate=YYYY-MM-DD` — Dentist only; returns expected, counted, variance, and status. Expected cash is opening float + cash payments − non-voided expenses for the clinic day.
- `POST /cashflow/close` — Dentist only; closes the declared date and stores expected amount, variance, reviewer, and close time.
- `GET /cashflow/expenses?month=YYYY-MM` — Dentist only; returns period total, category totals, and recent expense rows.
- `POST /cashflow/expenses` — Dentist only; requires positive integer DA amount, category, description, and occurrence date. Payee is optional.
- `DELETE /cashflow/expenses/:id` — Dentist only; voids an expense with actor/time audit fields. Expenses linked to a closed cash session cannot be voided.
- `GET /cashflow/profitability?month=YYYY-MM` — Dentist only; returns payment collections net of counter-payments, expense totals, and their difference for the same month.
- `GET /cashflow/acts` — Dentist only; returns active versioned clinic-act reference rows. The route does not mutate the catalogue.

## 10. Prescriptions / Ordonnances (`/prescriptions`)

### 10.1 Issue Digital Prescription
- **URL:** `POST /prescriptions`
- **Auth:** `DENTIST`, `INFORMATICIENNE`
- **Request Body:**
  ```json
  {
    "patientId": "uuid-patient",
    "clinicalSessionId": "uuid-session",
    "medicationsJson": [
      {
        "name": "Amoxicilline 1g",
        "dosage": "1 comprimé matin et soir",
        "durationDays": 7
      },
      {
        "name": "Ibuprofène 400mg",
        "dosage": "1 comprimé en cas de douleur (max 3/j)",
        "durationDays": 5
      }
    ],
    "careInstructions": "Prendre les comprimés au milieu des repas"
  }
  ```
- **Effect:** Stores prescription and pushes notification to patient's Oralia app.

---

### 10.2 View My Prescriptions
- **URL:** `GET /prescriptions/my`
- **Auth:** `PATIENT`
- **Response (200 OK):** Returns list of digital prescriptions.

---

## 11. Clinic Broadcasts & Holidays (`/broadcasts`)

### 11.1 View Pinned Announcements & Health Tips
- **URL:** `GET /broadcasts`
- **Auth:** Public
- **Response (200 OK):** Returns announcements, FAQs, and holiday notices.

---

### 11.2 Publish Holiday or Schedule Change
- **URL:** `POST /broadcasts`
- **Auth:** `DENTIST`, `INFORMATICIENNE`
- **Request Body:**
  ```json
  {
    "type": "HOLIDAY_ANNOUNCEMENT",
    "title": "Congé annuel d'été",
    "content": "Le cabinet sera fermé du 1er au 28 Août 2026",
    "holidayStartDate": "2026-08-01",
    "holidayEndDate": "2026-08-28",
    "isPinnedOnMobile": true
  }
  ```
- **Effect:** Appointments booked within these dates will be automatically blocked by the calendar validator.

---

## 12. Clinic Analytics & KPIs (`/analytics`)

### 12.1 Daily Clinic Performance Summary (C10)
- **URL:** `GET /analytics/daily-summary?date=2026-11-24`
- **Auth:** All Staff (`financials` section is omitted unless token belongs to `DENTIST`)
- **Response (200 OK):**
  ```json
  {
    "date": "2026-11-24",
    "appointments": {
      "totalBooked": 20,
      "completed": 14,
      "noShow": 3,
      "cancelled": 3,
      "noShowRatePercentage": 17.6,
      "noShowBaselinePercentage": 25,
      "performanceVsBaseline": "POSITIVE"
    },
    "quotas": {
      "newPatientSlots": 8,
      "existingPatientSlots": 9,
      "newPatientSharePercentage": 47.1,
      "targetPercentage": 40,
      "targetReached": true
    },
    "queue": {
      "totalQueued": 15,
      "patientsCompleted": 14,
      "emergenciesHandled": 2,
      "callbacksTriggered": 4,
      "estimatedTimeGainedMinutes": 72
    }
  }
  ```

---

## 13. Socket.io Real-Time Events

Connect to: `ws://localhost:5001` or your production domain.

### Rooms
1. **`clinic_staff`**: Joined by PC 1 (Informaticienne), PC 2 (Receptionist), and Dentist.
   - Emits `join:staff` after connecting.
2. **`patient_<patientId>`**: Joined privately by each patient.
   - Emits `join:patient` with `<patientId>` after connecting.

### Event Catalog

| Event Name | Sent To | Description | Payload |
| :--- | :--- | :--- | :--- |
| `queue:updated` | `clinic_staff` | Fired on check-in, step-out, emergency, or status change | Full updated queue list |
| `appointment:new_web_booking` | `clinic_staff` | New patient booked on website | `{ patient, appointment }` |
| `queue:my_position_changed` | `patient_<id>` | Emitted when someone ahead leaves or an emergency jumps in | `{ patients_before_you, estimated_wait_minutes }` |
| `queue:callback_alert` | `patient_<id>` | Receptionist pressed "Call Back" | `{ message: "Revenez au cabinet !" }` |

---

## 14. Error Response Format

All error responses return a standardized JSON structure with appropriate HTTP status codes:

```json
{
  "error": "Error message description",
  "details": [
    {
      "field": "telephone",
      "message": "String must contain at least 8 character(s)"
    }
  ]
}
```

| HTTP Status | Meaning |
| :--- | :--- |
| `400 Bad Request` | Validation failed or calendar rule violated (e.g., booking on a Friday/Sunday) |
| `401 Unauthorized` | Missing, expired, or invalid Bearer JWT token |
| `403 Forbidden` | Access denied (e.g., Non-dentist accessing `/payments/totals`) |
| `404 Not Found` | Patient, appointment, or treatment plan ID does not exist |
| `500 Server Error` | Unhandled server error |

---

## 15. Firebase Cloud Messaging (FCM Push Notifications)

The backend is integrated with **Firebase Admin SDK (FCM HTTP v1 API)** for project **`oralia-682db`**.

### Push Triggers & Payloads

1. **Queue "Call Back" (`QUEUE_CALLBACK`)**
   - Triggered when receptionist clicks `POST /api/v1/queue/:id/callback`
   - **Notification:**
     - Title: `📞 Revenez au cabinet !`
     - Body: `{patientName}, c'est bientôt votre tour. Merci de revenir dans la salle d'attente.`
   - **Data Payload:** `{ "type": "QUEUE_CALLBACK" }`

2. **24h Anti-No-Show Reminder (`APPOINTMENT_REMINDER`)**
   - Triggered by automated cron or `GET /api/v1/cron/reminders`
   - **Notification:**
     - Title: `🦷 Rappel de rendez-vous`
     - Body: `{patientName}, vous avez un rendez-vous {dateStr}. Confirmez votre présence dans l'application Oralia.`
   - **Data Payload:** `{ "type": "APPOINTMENT_REMINDER" }`

3. **Digital Prescription Alert (`NEW_PRESCRIPTION`)**
   - Triggered when dentist issues an ordonnance via `POST /api/v1/prescriptions`
   - **Notification:**
     - Title: `💊 Nouvelle ordonnance disponible`
     - Body: `{patientName}, une ordonnance a été ajoutée à votre compte Oralia.`
   - **Data Payload:** `{ "type": "NEW_PRESCRIPTION" }`

### Mobile App Integration
When a patient logs into the Oralia Mobile App, retrieve their FCM device token and register it:

```http
PATCH /api/v1/auth/patient/fcm-token
Authorization: Bearer <PATIENT_JWT_TOKEN>
Content-Type: application/json

{
  "fcmToken": "cK8Jk9xL...device_fcm_token"
}
```

---

## 16. Automated 24h Reminder Cron

- **Endpoint:** `GET /api/v1/cron/reminders`
- **Schedule on Vercel:** Every day at **08:00 AM** (`0 8 * * *`)
- **Action:** Scans for all appointments where:
  - `appointmentDate` is tomorrow ($T+24\text{h}$)
  - `status === 'BOOKED'`
  - `reminder24hSent === false`
- **Response:**
  ```json
  {
    "success": true,
    "sentCount": 5,
    "totalChecked": 5
  }
  ```
- **Security:** If `CRON_SECRET` is set in Vercel environment variables, include the header `Authorization: Bearer <CRON_SECRET>`.

## 17. Finance, Plans, and Reports

Finance and aggregate reporting endpoints require a signed-in user. Cash reconciliation, expenses, receipt archive, and reports are Dentist-only. Payment entry and patient-scoped payment workflows are limited to Dentist/Receptionist; estimate and care-sheet workflows allow Dentist/Informaticienne.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/payments/receipts?search=` | Dentist | Search immutable receipt snapshots by number, date, or patient. |
| `GET` | `/api/v1/cashflow/expenses?month=YYYY-MM` | Dentist | Expense totals, category breakdown, and recent expense rows. |
| `POST` | `/api/v1/cashflow/expenses` | Dentist | Record an expense in DA. |
| `DELETE` | `/api/v1/cashflow/expenses/:id` | Dentist | Void an expense with audit fields. |
| `GET` | `/api/v1/cashflow/close?sessionDate=YYYY-MM-DD` | Dentist | Read expected/count/variance for a cash session. |
| `POST` | `/api/v1/cashflow/count` | Receptionist | Submit the counted amount for Dentist follow-up. |
| `POST` | `/api/v1/cashflow/close` | Dentist | Reconcile and close the cash session for the requested date. |
| `GET` | `/api/v1/cashflow/profitability?month=YYYY-MM` | Dentist | Read collections, expenses, and net result. |
| `GET` | `/api/v1/cashflow/acts` | Dentist | Read the effective clinic-act catalogue. |
| `GET` | `/api/v1/plans/estimates?from=&to=` | Dentist/Informaticienne | Read estimate status counts and versions. |
| `POST` | `/api/v1/plans/estimates` | Dentist/Informaticienne | Create an estimate draft and first version. |
| `PATCH` | `/api/v1/plans/estimates/:id/status` | Dentist/Informaticienne | Advance an estimate through its allowed statuses. |
| `POST` | `/api/v1/plans/estimates/:id/versions` | Dentist/Informaticienne | Add a revised estimate version. |
| `GET` | `/api/v1/plans/acts` | Dentist/Informaticienne | Read effective clinic acts for care-sheet preparation. |
| `POST` | `/api/v1/plans/care-sheets` | Dentist/Informaticienne | Save a care-sheet snapshot. |
| `GET` | `/api/v1/plans/care-sheets?patientId=` | Dentist/Informaticienne | Read prepared care sheets, optionally for one patient. |
| `GET` | `/api/v1/reports/:reportKey?from=&to=` | Dentist | Read one allowlisted report; some reports return an explicit unavailable state when source data is absent. |
| `POST` | `/api/v1/reports/builder` | Dentist | Run a validated aggregate report using allowlisted dimensions, measures, and chart types. |

## 18. Schema Redesign, Security & Admin Endpoints (2026-12-27)

### 18.1 Authentication & Session Lifecycle (`/auth`)
- `POST /api/v1/auth/staff/login` — Rate-limited + DB-backed lockout (`423 Locked` after `maxFailedAttempts`, default `5`, for `15` min). Returns short-lived `token` (`15m`), `refreshToken` (`7d`), `mustChangePassword`, `staff`, and `user`.
- `POST /api/v1/auth/staff/refresh` — Rotates `refreshToken` and returns a new JWT.
- `POST /api/v1/auth/staff/logout` — Revokes active `StaffSession` (`sid`) and logs `STAFF_LOGOUT`.
- `POST /api/v1/auth/staff/change-password` — Changes password (enforces `minPasswordLength`, letter + digit), clears `mustChangePassword`, revokes prior sessions.
- `POST /api/v1/auth/staff/reset-request` — Public; notifies `DENTIST` in `clinic_notification`.
- `POST /api/v1/auth/patient/login` — Matches `(surname, firstName, telephone)` on `normalized_phone`; returns `409` if phone already belongs to a different patient.

### 18.2 Admin, Security Policy, Backups & Notifications (`/admin`, `/system`, `/notifications`)
- `GET /api/v1/admin/users`, `POST /api/v1/admin/users`, `PATCH /api/v1/admin/users/:id/status`, `POST /api/v1/admin/users/:id/reset-password`, `POST /api/v1/admin/users/:id/unlock` (`DENTIST` only)
- `GET /api/v1/admin/permissions` (all staff), `PUT /api/v1/admin/permissions` (`DENTIST` only; rejects granting R2 zones to non-Dentist)
- `GET /api/v1/admin/security-policy` (all staff), `PUT /api/v1/admin/security-policy` (`DENTIST` only), `GET /api/v1/admin/security/login-attempts` (`DENTIST` only)
- `GET /api/v1/admin/audit-logs` (`DENTIST` only), `GET /api/v1/admin/backups`, `POST /api/v1/admin/backups` (`DENTIST` only)
- `GET /api/v1/system/status`, `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read` (all staff)

### 18.3 Patients, Duplicates, Anamnèse History & Oralia Consent (`/patients`)
- `GET /api/v1/patients/duplicates?telephone=&surname=&firstName=&dateOfBirth=` — Duplicate candidate detection (same normalized phone or same name + DOB).
- `POST /api/v1/patients` & `PATCH /api/v1/patients/:id` — Supports `fileNumber` (`P-XXXX`), `phoneShared`, `dateOfBirth`, `sex`, `address`, `commune`, `emergencyContactName`, `emergencyContactPhone`, `noSmartphone`. `POST` returns `duplicateCandidates[]`.
- `PATCH /api/v1/patients/:id/archive` (`DENTIST`, `INFORMATICIENNE`) — Soft-archive (no hard delete; archived records return `404` on `GET /patients/:id`).
- `PUT /api/v1/patients/:id/medical-alert` — Structured fields (`allergies[]`, `hasAnticoagulants`, `isPregnant`, per-item `*Controlled` booleans, `suspendedById`/`suspendedAt`); appends immutable row to `medical_alert_history`.
- `GET /api/v1/patients/:id/medical-alert/history` (`DENTIST`, `INFORMATICIENNE`, `ASSISTANT`) — Full dated Anamnèse history.
- `POST /api/v1/patients/:id/oralia-consent` & `GET /api/v1/patients/:id/oralia-consent` — Records or withdraws Oralia mobile sync consent.

### 18.4 Treatments, Sessions, Closures, Broadcasts & Derived Balances
- **Derived Balances:** `totalPaidDA` and `remainingBalanceDA` are derived from `Payment` minus approved reversals via SQL view `v_treatment_plan_balance` (and `v_patient_balance_lookup` for Receptionist). `GET /api/v1/payments/patient/:patientId` also returns `planBalances[]`.
- `GET /api/v1/payments/codes` — Returns `payment_code` lookup rows (`V1=1000`, `V2=2000`, `V5=5000`, `V10=10000`, `V40=40000`).
- `POST /api/v1/treatments`, `POST /api/v1/treatments/:id/items`, `PATCH /api/v1/treatments/items/:itemId`, `PATCH /api/v1/treatments/:id/archive` — Supports `sessionsPlanned`, `sessionsDone`, `items[]` with validated FDI tooth codes (`11–48`, `51–85`).
- `POST /api/v1/sessions` & `PATCH /api/v1/sessions/:id/archive` — Supports optional `toothFdi` (FDI validated). `GET /api/v1/sessions/patient/:patientId` restricts clinical notes away from `RECEPTIONIST` (`403`).
- `GET /api/v1/closures`, `POST /api/v1/closures`, `PATCH /api/v1/closures/:id` — Manages weekly (`Friday`/`Sunday`) and date-range leave closures.
- `POST /api/v1/appointments/staff` — Accepts `isEmergency` and `rescheduledFromId`; rejects closed days and non-emergency slot collisions.
- `PATCH /api/v1/appointments/:id/status` & `PATCH /api/v1/queue/:id/status` — Restricted to `DENTIST`, `INFORMATICIENNE`, `RECEPTIONIST` (`ASSISTANT` is read-only, receives `403`).
- `POST /api/v1/broadcasts` — Uses `BroadcastType` enum (`Congés annuels`, `Fermeture exceptionnelle`, `Horaires spéciaux`, `Conseil santé`, `FAQ`, accepting legacy aliases) plus `blocksAgenda` and `createdById`.
- **Socket.io Auth:** Requires JWT in `socket.handshake.auth.token` (or `Authorization: Bearer ...`). Rooms (`clinic_staff`, `role_<ROLE>`, `patient_<id>`) are assigned from verified JWT identity.



