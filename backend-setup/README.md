# Oralia Backend — Vercel Deployment Guide

This backend is ready for serverless hosting on **Vercel** with **Neon DB (PostgreSQL)**.

---

## 1. Quick Deployment Steps

### Option A: Via GitHub (Recommended)

1. Push this repository to GitHub.
2. Go to [vercel.com](https://vercel.com) and click **"Add New Project"**.
3. Import your GitHub repository.
4. **Important**: In the configuration screen:
   - If `backend-setup` is a subfolder in your repo, set **Root Directory** to `backend-setup`.
   - Build Command: `npm run build` (or leave default, `package.json` already defines `build` and `postinstall`).
   - Output Directory: Leave default.
5. Add the **Environment Variables** (see below).
6. Click **Deploy**.

### Option B: Via Vercel CLI

```bash
cd backend-setup
npm i -g vercel
vercel login
vercel
# Follow prompts, set environment variables when prompted or in dashboard
vercel --prod
```

---

## 2. Environment Variables Required on Vercel

In your **Vercel Project Settings > Environment Variables**, add the following:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | Neon DB Pooled Connection URL (must include `-pooler` and `sslmode=require`) | `postgresql://neondb_owner:***@ep-round-cloud-pooler.c-4.eu-central-1.aws.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET` | Secret key for signing Staff and Patient JWT tokens | `oralia-super-secret-jwt-key-2026` |
| `JWT_EXPIRES_IN` | Token expiration duration | `7d` |
| `NODE_ENV` | Environment | `production` |
| `FCM_SERVER_KEY` | *(Optional)* Firebase Cloud Messaging Server Key for mobile push callbacks & reminders | `AAAA...` |
| `CRON_SECRET` | *(Optional)* Secret token to protect the automated reminder cron route | `random-secret-string` |

---

## 3. Automated Reminders (Vercel Cron Jobs)

Vercel automatically registers cron jobs defined in `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/v1/cron/reminders",
      "schedule": "0 8,18 * * *"
    }
  ]
}
```

- This triggers daily at **08:00 AM** and **06:00 PM** to query upcoming appointments ($T+24\text{h}$) and send anti-no-show reminders.
- In local development (`npm run dev`), the cron job is handled in-memory by `node-cron` via `src/server.js`.

---

## 4. Real-Time WebSockets (Socket.io) Note on Serverless

- **On Vercel**: Serverless functions freeze between invocations, so long-lived WebSocket connections (`ws://`) cannot stay open indefinitely to a serverless container. The codebase includes a fallback emitter in `src/config/socket.js` so that queue updates, check-ins, and emergencies never crash or fail on Vercel.
- **For Live Clinic PCs in Production**: If the clinic PCs (PC 1 Informaticienne & PC 2 Receptionist) require persistent bi-directional real-time push:
  1. You can run `npm run dev` / `node src/server.js` directly on a clinic local server or a container service (e.g. Railway, Render, Fly.io, or VPS).
  2. Or connect Socket.io with a hosted service like Pusher, Ably, or Supabase Realtime.

