# Oralia DPMS

Desktop Practice Management System for a private dental clinic in Bouira, Algeria (French-only UI, light theme, offline-tolerant).

## Repository Structure

- `backend-setup/` — Node.js / Express 5 / Prisma 7 / PostgreSQL / Socket.io API (`/api/v1`)
- `frontend/` — Electron + React 19 + TypeScript + Vite + Tailwind CSS v4 desktop application
- `docs/` — Architecture and API gap specifications (e.g. `docs/backend-needs-DPMS-87.md`)

## Quick Start (Frontend)

Requires **Node.js 20.19+ or 22.12+** (verified on `v22.20.0`).

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Verify types, production bundle, and lint before opening a PR:

```bash
cd frontend
npm run build
npm run lint
```

## Quick Start (Backend)

See [`backend-setup/README.md`](./backend-setup/README.md) and [`backend-setup/API_DOCUMENTATION.md`](./backend-setup/API_DOCUMENTATION.md).
