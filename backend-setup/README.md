# Oralia Dental Clinic — Backend & Vercel Deployment Guide

**Live Production API:**  
👉 **`https://oralia-dpms-backend.vercel.app`**  
👉 **Health Check:** `https://oralia-dpms-backend.vercel.app/api/health`  
👉 **API Base URL:** `https://oralia-dpms-backend.vercel.app/api/v1`

---

## 1. Quick Deployment Steps

### Option A: Via GitHub (Continuous Deployment)

1. Push your repository to GitHub.
2. In [Vercel](https://vercel.com), create a project and import `ayoubbenam07/Oralia-DPMS`.
3. Set **Root Directory** to `backend-setup`.
4. Configure the Environment Variables (see section 2 below).
5. Deploy! Vercel automatically runs `prisma generate` during every build.

### Option B: Via Vercel CLI

```bash
cd backend-setup
npm i -g vercel
vercel login
vercel --prod
```

---

## 2. Environment Variables Required on Vercel

In your **Vercel Project Settings > Environment Variables**, add the following:

| Variable | Required | Description | Example |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | **Yes** | Neon DB Pooled Connection URL (with `-pooler` and `sslmode=require`) | `postgresql://neondb_owner:***@ep-steep-mode-bh976sxg-pooler.c-10.eu-central-1.aws.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET` | **Yes** | Secret key for signing Staff and Patient JWT tokens | `oralia-super-secret-jwt-key-2026` |
| `JWT_EXPIRES_IN` | No | Token expiration duration (default: `7d`) | `7d` |
| `NODE_ENV` | **Yes** | Environment | `production` |
| `FIREBASE_SERVICE_ACCOUNT` | **Yes** | Full Firebase Service Account JSON string for project `oralia-682db` | `{"type":"service_account","project_id":"oralia-682db",...}` |
| `CRON_SECRET` | No | Optional secret token to secure `/api/v1/cron/reminders` | `my-cron-secret-2026` |

---

## 3. Firebase Cloud Messaging (FCM HTTP v1 API)

The backend uses the official **Firebase Admin SDK** for high-priority push notifications to patients' mobile devices:
- **Queue Callbacks (`QUEUE_CALLBACK`)**: Receptionist calls stepped-out patients back to the clinic.
- **24h Anti-No-Show Reminders (`APPOINTMENT_REMINDER`)**: Automated reminders to confirm attendance.
- **Digital Prescriptions (`NEW_PRESCRIPTION`)**: Alerts patients when a new ordonnance is issued.

### Credentials Setup:
- **Local Development**: Read automatically from `backend-setup/firebase-service-account.json` (git-ignored for security).
- **Production (Vercel)**: Configured via the `FIREBASE_SERVICE_ACCOUNT` environment variable.

---

## 4. Automated Reminders (Vercel Cron Jobs)

Vercel automatically triggers cron jobs defined in `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/v1/cron/reminders",
      "schedule": "0 8 * * *"
    }
  ]
}
```

- **Schedule**: Every day at **08:00 AM** (compliant with Vercel Hobby Free Tier's 1-execution-per-day limit).
- **Action**: Queries all appointments scheduled for tomorrow ($T+24\text{h}$) with `status = 'BOOKED'` and sends push notifications to patients' devices.
- **Twice-Daily Option (100% Free)**: If you want reminders at both 08:00 and 18:00, use [cron-job.org](https://cron-job.org) pointing to `https://oralia-dpms-backend.vercel.app/api/v1/cron/reminders`.
