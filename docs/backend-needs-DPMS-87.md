# Backend Endpoints Needed — DPMS-87 (Foundations & Access)

Currently, the frontend uses typed API modules (`src/renderer/src/api/auth.api.ts` and `src/renderer/src/api/admin.api.ts`) backed by local mock adapters (`VITE_USE_MOCK_ACCESS !== 'false'` and `VITE_USE_MOCK_ADMIN !== 'false'`).

Below is the contract required from `backend-setup/` (prefix `/api/v1`) to replace those mock adapters in production.

---

## 1. Authentication & Session Lifecycle (`auth.api.ts`)

| Method | Path | RBAC | Request Body | Response (`200` / `201`) | Notes |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/auth/staff/login` | Public | `{ "username": "string", "password": "string" }` | `{ "token": "jwt", "refreshToken": "string", "expiresIn": "15m", "mustChangePassword": boolean, "staff": { "id", "fullName", "username", "role", "pcStation", "canViewTotals", "mustChangePassword" }, "user": ... }` | **Implemented.** Returns `423 Locked` (with `lockedUntil`) after `maxFailedAttempts` (5), `403` when disabled, `401` on invalid credentials. |
| `POST` | `/auth/staff/logout` | Authenticated staff | `{ "refreshToken"?: "string" }` | `{ "ok": true }` | **Implemented.** Revokes active `staff_session` and appends `STAFF_LOGOUT` to `audit_log`. |
| `POST` | `/auth/staff/refresh` | Public (with refresh token) | `{ "refreshToken": "string" }` | `{ "token": "jwt", "refreshToken": "string", "expiresIn": "15m" }` | **Implemented.** Rotates refresh token and issues fresh 15m JWT. |
| `POST` | `/auth/staff/change-password` | Authenticated staff | `{ "currentPassword"?: "string", "newPassword": "string" }` | `{ "ok": true }` | **Implemented.** Enforces `minPasswordLength` + letter + digit, clears `mustChangePassword`, revokes prior sessions. |
| `POST` | `/auth/staff/reset-request` | Public | `{ "username": "string" }` | `{ "ok": true }` | **Implemented.** Creates a `PASSWORD_RESET_REQUEST` notification for `DENTIST`. |

---

## 2. Staff Account Management — M4 (`admin.api.ts`)

| Method | Path | RBAC | Request Body | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/admin/users` | `DENTIST` only | — | `StaffAccountRecord[]` (`id`, `fullName`, `username`, `initials`, `role`, `roleLabel`, `pcStation`, `lastAccessLabel`, `status`: `'ACTIVE' \| 'DISABLED' \| 'LOCKED'`) | Lists the 4+ clinic staff accounts and last login timestamps. |
| `POST` | `/admin/users` | `DENTIST` only | `{ "fullName": "string", "username": "string", "role": "StaffRole", "pcStation": "string", "temporaryPassword": "string" }` | `StaffAccountRecord` | Creates staff account with `mustChangePassword = true`. |
| `PATCH` | `/admin/users/:id/status` | `DENTIST` only | `{ "status": "ACTIVE" \| "DISABLED" }` | `StaffAccountRecord` | Disables or reactivates non-dentist staff accounts (`A1d` enforces `DISABLED`). |
| `POST` | `/admin/users/:id/reset-password` | `DENTIST` only | `{}` | `{ "temporaryPassword": "string" }` | Generates one-time password, unlocks account if `LOCKED`, and sets `mustChangePassword = true`. |
| `POST` | `/admin/users/:id/unlock` | `DENTIST` only | `{}` | `{ "ok": true }` | Clears failed login attempt counter (`A1c`). |

---

## 3. Role-Permission Matrix — M5 (`admin.api.ts`)

| Method | Path | RBAC | Request Body | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/admin/permissions` | Authenticated staff | — | `PermissionMatrix` (`Record<StaffRole, Record<PermissionZone, boolean>>`) | Loaded at session start so `can(role, zone)` enforces live cabinet permissions. |
| `PUT` | `/admin/permissions` | `DENTIST` only | `PermissionMatrix` | `PermissionMatrix` | Server MUST reject any attempt to grant `payments_totals`, `reports`, `backup`, `journal`, `settings`, or `users` to non-`DENTIST` roles (rule R2). |

---

## 4. Security Policy & Login Attempts — M12 (`admin.api.ts`)

| Method | Path | RBAC | Request Body | Response | Notes |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/admin/security-policy` | Authenticated staff | — | `{ "idleLockMinutes": number, "maxFailedAttempts": number, "minPasswordLength": number }` | Defaults: `5` min, `5` attempts, `12` chars. |
| `PUT` | `/admin/security-policy` | `DENTIST` only | `{ "idleLockMinutes": number, "maxFailedAttempts": number, "minPasswordLength": number }` | `SecurityPolicySettings` | Persists clinic-wide lock delay and password rules. |
| `GET` | `/admin/security/login-attempts` | `DENTIST` only | — | `LoginAttemptRecord[]` (`id`, `username`, `station`, `timestamp`, `outcome`, `detail`) | Powers M12 « Voir les tentatives de connexion » drawer. |

---

## 5. System Status, Notifications & Audit (`StatusBar`, `NotificationDrawer`, `A8`)

| Method | Path | RBAC | Response | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/system/status` | Authenticated staff | `{ "syncPeerOnline": boolean, "lastSavedAt": string, "lastBackupAt": string \| null, "backupOverdue": boolean, "appVersion": string }` | **Implemented.** Feeds the `StatusBar` (`backupOverdue` flips true if > 48h since last `COMPLETED` row in `backup_log`). |
| `GET` | `/notifications` | Authenticated staff (role-filtered) | `ClinicNotification[]` | **Implemented.** Reads `clinic_notification` scoped to user's role or user ID. |
| `PATCH` | `/notifications/:id/read` | Authenticated staff | `{ "isRead": true }` | **Implemented.** Marks notification as read (ownership/role checked). |
| `GET` / `POST` | `/admin/backups` | `DENTIST` only | `BackupLog[]` / `BackupLog` | **Implemented.** Lists and records backup metadata (`backup_type`, `status`, `sizeBytes`, `checksumSha256`). |
| `GET` | `/admin/audit-logs` | `DENTIST` only | `AuditLog[]` | **Implemented.** Reads immutable `audit_log` entries. |
