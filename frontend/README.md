# Oralia DPMS — Frontend (Electron + React + TypeScript)

Desktop frontend for Oralia DPMS built with **Electron**, **React 19**, **TypeScript**, **Vite (`electron-vite`)**, and **Tailwind CSS v4**.

## Prerequisites

- **Node.js:** `^20.19.0 || >=22.12.0`
- **npm:** `>=10`

## Setup & Development

```bash
cp .env.example .env
npm install
npm run dev
```

## Environment Variables

Configure these in `frontend/.env` (see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `https://oralia-dpms-backend.vercel.app/api/v1` | Backend API base URL (set to `http://localhost:5001/api/v1` for local backend). |
| `VITE_DEV_BYPASS` | `true` (dev only) | Set to `false` in dev to test the real `/login` screen on launch; always disabled in production builds. |
| `VITE_USE_MOCK_ACCESS` | `true` | Uses local mock adapters for unimplemented access endpoints (A2 reset request, A3 password change). |
| `VITE_USE_MOCK_ADMIN` | `true` | Uses local mock adapters for unimplemented M4/M5/M12 admin endpoints. |

## Verification & Build Commands

```bash
npm run build        # Runs typecheck:node, typecheck:web, and electron-vite build
npm run lint         # Runs ESLint + Prettier checks
npm run format       # Formats files with Prettier

# Platform packages
npm run build:win
npm run build:mac
npm run build:linux
```

## Seed Staff Accounts (Login Screen)

All seed accounts share password `Oralia2026!`:
- `dentist` (`DENTIST` — admin)
- `informaticienne` (`INFORMATICIENNE` — PC 1)
- `receptionist` (`RECEPTIONIST` — PC 2)
- `assistant` (`ASSISTANT`)
