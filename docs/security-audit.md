# Security Audit Report — Oralia DPMS (`backend-setup/`)

*Audit Date: 2026-12-27 · Scope: `backend-setup/` (Express 5 API, Prisma 7, PostgreSQL, Socket.io, dependencies)*

---

## 1. Automated Scan Summary & Raw Tool Output

### 1.1 `npm audit` (Executed in `backend-setup/`)
Result: **19 vulnerabilities (8 moderate, 9 high, 2 critical)** — all transitive inside `prisma` / `@prisma/dev` / `@prisma/config` (`@hono/node-server`, `hono`, `effect`, `deepmerge-ts`, `valibot`, `mysql2`, `fast-uri`), `express` / `socket.io` (`body-parser`, `proxy-addr`, `qs`, `websocket-driver`), and dev-only `nodemon` (`minimatch`, `brace-expansion`, `cross-spawn`, `semver`).

<details>
<summary>Raw output of <code>cd backend-setup && npm audit</code></summary>

```text
# npm audit report

@hono/node-server  <=2.1.2 (moderate) — node_modules/@prisma/dev -> prisma
body-parser  2.0.0 - 2.3.0 (high) — DoS via trailing bytes after compressed body
brace-expansion  4.0.0 - 5.0.11 (high) — DoS via unbounded expansion
cross-spawn  7.0.0 - 7.1.0 (critical) — Windows batch command injection (dev/CLI tooling)
deepmerge-ts  <8.0.0 (high) — node_modules/@prisma/config -> prisma
effect  <=3.22.0 (high) — node_modules/@prisma/config -> prisma
fast-uri  3.0.0 - 3.1.8 (high)
hono  <=4.13.24 (moderate) — node_modules/@prisma/dev -> prisma
minimatch  7.0.0 - 11.0.7 (moderate) — node_modules/nodemon
mysql2  <=3.24.6 (high) — node_modules/prisma
proxy-addr  1.1.0 - 2.0.7 (critical) — IP spoofing via IPv4-mapped IPv6 trust subnet
qs  2.2.5 - 6.16.0 (moderate)
semver  7.0.0 - 7.8.5 (moderate)
valibot  <=1.4.1 (moderate) — node_modules/@prisma/dev -> prisma
websocket-driver  <=0.8.2 (high)

19 vulnerabilities (8 moderate, 9 high, 2 critical)
```

</details>

### 1.2 `gitleaks` & `semgrep`
- `npx --yes gitleaks detect --no-banner`: **Not available in environment** (`npm error could not determine executable to run`; `gitleaks` binary not installed).
- `npx --yes semgrep --config auto backend-setup/src`: **Not available in environment** (`npm error could not determine executable to run`; `semgrep` CLI not installed).
- **Manual secret & git-history check performed:**
  - `git log --all --name-only` showed only `.env.example` files (`backend-setup/.env.example`, `frontend/.env.example`); no `.env`, `.pem`, or `firebase-service-account.json` committed.
  - `rg` across `backend-setup/` and `frontend/src/` confirmed no hardcoded API keys or private keys; default seed password in `prisma/seed.js` was gated behind `NODE_ENV !== 'production'` + `SEED_INITIAL_PASSWORD` check.

---

## 2. Security Findings Register (Fixed vs. Open / To Verify)

| ID | Severity | Location (`file:line`) | Abuse Scenario (1 sentence) | Minimal Fix | Confidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | **Critical** | `backend-setup/src/config/env.js:7` | A hardcoded fallback JWT secret (`oralia-dev-secret-change-in-production`) lets an attacker forge valid `DENTIST` JWTs whenever `JWT_SECRET` is missing. | Fail fast in `production` if `JWT_SECRET` is unset or `< 32` chars; generate a random ephemeral secret in non-production. | High | **Fixed** |
| **SEC-02** | **Critical** | `backend-setup/src/modules/auth/auth.service.js:48` (prior) | Any caller knowing only a patient's phone number can call `POST /auth/patient/login` and receive that patient's JWT, reading their prescriptions and appointments. | Require `(surname, firstName, telephone)` match on `normalized_phone`; return `409` instead of logging into another person's dossier when phone already belongs to someone else. | High | **Fixed** |
| **SEC-03** | **Critical** | `backend-setup/src/config/socket.js:11` (prior) | An unauthenticated client can connect to Socket.io and emit `join:staff` or `join:patient` with any `patientId` to eavesdrop on live clinic queue and patient updates. | Enforce JWT verification in `io.use(...)`, verify active staff session / patient ownership, and bind rooms from verified `socket.user`. | High | **Fixed** |
| **SEC-04** | **High** | `backend-setup/src/modules/auth/auth.service.js:10` (prior) | An attacker can brute-force staff passwords online with zero server-side rate limiting or account lockout. | Add `express-rate-limit` (`authRateLimiter`) and DB-backed 5-attempt lockout (`failed_login_attempts`, `locked_until`, `423 Locked`) plus `login_attempt` logging. | High | **Fixed** |
| **SEC-05** | **High** | `backend-setup/src/app.js:23` (prior) & missing `helmet` | Wildcard `cors()` allows any malicious website to make credentialed cross-origin requests from a staff browser, and missing security headers weaken browser protections. | Enable `helmet()` and restrict HTTP & Socket.io CORS to `CORS_ORIGINS` allowlist + Electron origin policy. | High | **Fixed** |
| **SEC-06** | **High** | `backend-setup/src/modules/payments/payments.service.js` (prior) | DB connection ran as table owner/superuser with no PostgreSQL role separation, allowing any SQL path or compromised query to bypass `RECEPTIONIST` financial isolation (`AT-02`). | Create `app_dentist`, `app_informaticienne`, `app_receptionist`, `app_assistant` roles, least-privilege GRANTs, `v_patient_balance_lookup` view, RLS, and `withDbRole` `SET LOCAL ROLE`. | High | **Fixed** |
| **SEC-07** | **High** | `backend-setup/src/modules/appointments/appointments.routes.js:76` & `queue.routes.js:73` (prior) | `ASSISTANT` (chairside read-only role) could mutate appointment statuses (`CANCELLED`/`COMPLETED`) and queue statuses (`IN_CHAIR`/`DONE`). | Replace `allStaff` with `requireRole('DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST')` on status mutation routes. | High | **Fixed** |
| **SEC-08** | **High** | `backend-setup/src/modules/sessions/sessions.routes.js:21` (prior) | `RECEPTIONIST` could query `GET /sessions/patient/:patientId` and read clinical session notes (`progressNotes`, diagnoses). | Reject `RECEPTIONIST` in `getPatientSessions` (`403`) and enforce RLS on `ClinicalSession` / `MedicalAlert` / `Prescription`. | High | **Fixed** |
| **SEC-09** | **High** | `backend-setup/src/app.js:78` & controllers (prior) | Unhandled errors returned `err.message` directly in `500` responses, leaking Prisma SQL/schema details to clients. | Return generic `'Internal Server Error'` for `status >= 500` across global error handler and module controllers. | High | **Fixed** |
| **SEC-10** | **High** | `backend-setup/src/app.js:48` (prior) | `GET /api/v1/cron/reminders` allowed unauthenticated execution whenever `CRON_SECRET` was unset. | Require `CRON_SECRET` to be configured and match `Bearer <CRON_SECRET>` unconditionally. | High | **Fixed** |
| **SEC-11** | **High** | `backend-setup/prisma/migrations/20261227150000` & `160000` | Mutable `Payment` and `audit_log` rows could be altered or deleted to hide cash theft. | Add PostgreSQL `BEFORE UPDATE OR DELETE` triggers raising exceptions on `Payment`, `audit_log`, and `medical_alert_history`. | High | **Fixed** |
| **SEC-12** | **Medium** | `backend-setup/src/modules/patients/patients.routes.js`, `treatments.routes.js`, `payments.routes.js`, etc. | Non-UUID `:id` params reached Prisma raw queries or lookups without format validation, and `updatePatient` did not exist with explicit field allowlisting. | Add `uuidParam` middleware on UUID routes and explicit field-by-field allowlisting in services. | High | **Fixed** |
| **SEC-13** | **Medium** | `backend-setup/package.json` (`proxy-addr`, `body-parser`, `prisma` transitive deps) | Transitive `proxy-addr <=2.0.7` (IPv4-mapped IPv6 trust subnet spoofing) and `body-parser` DoS exist in `node_modules`. | Run `npm audit fix` (and `prisma` major upgrade when scheduled) after verifying compatibility; keep `trust proxy` set to `1` behind Vercel/nginx reverse proxy. | Medium | **Open (to verify with `npm audit fix` in dedicated dependency PR)** |
| **SEC-14** | **Medium** | `backend-setup/src/modules/auth/auth.service.js` (`patientLogin`) | Patient mobile login currently verifies `(surname, firstName, telephone)` without an OTP/SMS or clinic PIN, so someone knowing a patient's full name and phone could register/sign in. | Documented as **to verify** with clinic: add clinic-issued 6-digit activation PIN or OTP before full mobile launch. | Medium | **Open (product decision / to verify)** |
| **SEC-15** | **Low** | `backend-setup/` static analysis (`gitleaks` / `semgrep`) | `gitleaks` and `semgrep` binaries were unavailable in this environment, so full automated SAST/git-history secret verification was not executed by those tools. | Run `gitleaks detect` and `semgrep --config auto` in CI (GitHub Actions) before production deployment. | High | **Open (to verify in CI)** |
