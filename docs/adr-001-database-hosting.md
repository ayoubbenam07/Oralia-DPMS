# ADR-001: Database Hosting & Continuity Architecture (Local LAN vs. Cloud vs. Hybrid)

- **Status:** Proposed (Decision Document — No Infrastructure Change Executed)
- **Date:** 2026-12-27
- **Context:** Oralia DPMS serves a private dental clinic with two desktop workstations connected via a local Ethernet LAN cable:
  - **PC 1 (Dentist / Informaticienne):** Chairside clinical entry, treatment plans, financial totals, administration.
  - **PC 2 (Receptionist):** Waiting room check-in, live queue, appointments, individual cash instalments.
  - The SRS specifies **offline-capable local clinic operation on a 2-PC LAN**, whereas the current prototype runs an Express backend on Vercel connected to a cloud PostgreSQL database (Neon).

---

## 1. Options Compared

| Criterion | Option A: Local Primary on PC 1 (LAN) | Option B: Cloud DB Only (Current Vercel + Neon) | Option C: Hybrid (Local Primary on PC 1 + Automated Encrypted Cloud Backup / Sync Outbox) |
| :--- | :--- | :--- | :--- |
| **Offline / Internet-outage behaviour** | Full clinic operation continues uninterrupted over the LAN cable. | **Clinic halts:** reception, queue, and chairside records fail whenever clinic internet drops. | Full clinic operation continues uninterrupted over the LAN; mobile-sync outbox (`oralia_sync_outbox`) queues and flushes once internet returns. |
| **Behaviour when PC 1 is off or power is cut** | PC 2 loses DB access until PC 1 boots; unbuffered writes during sudden power loss rely on PostgreSQL WAL recovery (requires UPS + auto-restart). | PC 2 stays online if internet works, unless clinic router also lost power. | Same as Option A for live LAN; latest cloud backup exists up to the last scheduled snapshot. |
| **Backup & Restore** | Local disk / external USB / NAS backup only; vulnerable to fire, theft, or single-disk failure unless offsite copy exists. | Managed cloud snapshots / PITR (depends on Neon tier). | Automated local `pg_dump` + encrypted (`age`/`gpg`) offsite upload to cloud object storage / Google Drive / S3 + periodic restore drills. |
| **Security & Data Residency (Algerian Health Law 18-07)** | Patient medical records stay physically inside the clinic on LAN; minimal external attack surface. | Sensitive patient health data transits public internet and resides on third-party US/EU cloud servers. | Sensitive clinical & financial data stays inside the clinic LAN; **only anonymized `oralia_sync_outbox` queue tokens** (`appointment_token`, `patients_ahead`, `estimated_wait_mins`, `call_flag`) and encrypted backups leave the clinic. |
| **Cost** | \$0/month recurring; one-time UPS (~15,000–25,000 DZD) + SSD. | Monthly Neon + Vercel Pro tiers as clinic data/connections grow; cold starts on serverless. | \$0–\$5/month (UPS one-time + cheap encrypted backup storage + free/minimal cloud relay for Oralia Mobile App). |
| **Engineering Effort** | Low–Medium: PostgreSQL + Node service installed on PC 1, static LAN IP, Windows/Linux service wrapper. | Zero change today, high operational risk in clinic. | Medium: Option A + backup/restore script + lightweight outbox dispatcher for the mobile app. |

---

## 2. Recommendation

**Adopt Option C (Hybrid: Local PostgreSQL Primary on PC 1 + Encrypted Offsite Backup + Minimal-Data Outbox Relay).**

1. **Primary Database & Backend on PC 1:** PostgreSQL 16/18 and the Express API run locally on PC 1 (`192.168.1.10:5432` / `:5001`) over the dedicated clinic LAN. PC 2 connects exclusively over the LAN (`TLS` or SSH/WireGuard/LAN-bound firewall allowing only PC 2's static IP).
2. **Data Residency & Offline Resilience:** All patient identities, Anamnèse, clinical sessions, and payments remain local, guaranteeing < 5 ms latency and 100% uptime during ADSL/4G outages.
3. **Mobile App Sync:** Only the consented minimal payload in `oralia_sync_outbox` (hashed `appointment_token`, `patients_ahead`, `estimated_wait_mins`, `call_flag`) is pushed to the cloud relay when internet is available.

---

## 3. Power-Cut & Disaster Recovery Plan

Because dental clinics in Algeria experience occasional power cuts and PC 1 is the primary host:

1. **Hardware Protection (Mandatory):**
   - Connect PC 1, the LAN switch, and the clinic router to an **offline/line-interactive UPS (minimum 1000 VA / 600 W)** with USB shutdown signaling (`apcupsd` / `nut`) so PostgreSQL flushes WAL cleanly if power stays out > 10 minutes.
2. **Automatic Restart After Power Restoration:**
   - Enable **BIOS "AC Power Loss -> Power On"** on PC 1 so the machine boots automatically when electricity returns.
   - Run PostgreSQL (`postgresql.service`) and the Oralia backend (`systemd` / NSSM Windows Service) with `Restart=always` and `RestartSec=5`.
   - PostgreSQL WAL crash recovery replays uncommitted/committed pages automatically on startup.
3. **Daily Backup Schedule (Logged in `backup_log`):**
   - **13:00 (Midday) & 19:30 (End of day):** Automated `pg_dump -Fc` (custom compressed format) to local secondary drive + encrypted copy (`gpg` / `age`) to USB/offsite storage.
   - Each run records `status`, `size_bytes`, `checksum_sha256`, and `completed_at` into `backup_log`; `GET /api/v1/system/status` flags `backupOverdue: true` in the StatusBar if > 48h pass without a `COMPLETED` backup.
4. **Monthly Restore Test (Drill):**
   - On the first Saturday of each month, restore the latest encrypted `.dump` into a throwaway database (`oralia_restore_test`), run row-count and `v_treatment_plan_balance` checksum comparisons against live totals, and record the verification in `backup_log`.
