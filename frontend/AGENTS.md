# Oralia DPMS — Agent & Team Guidelines

This is a team project built with **Electron + React 19 + TypeScript + Vite (`electron-vite`)**.  
All AI agents and contributors MUST use the established libraries, patterns, and design tokens below—do not introduce competing libraries (e.g., raw `fetch`, Redux, CSS-in-JS, or other icon packs).

---

## 1. Approved Stack & Libraries

All required packages are already installed in `package.json`:

| Purpose                    | Library                                  | How to Use in This Repo                                                                                                                 |
| -------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **HTTP Client**            | `axios`                                  | Always import `apiClient` from `src/renderer/src/api/client.ts`. Never use raw `fetch()` or create separate `axios.create()` instances. |
| **Server State & Caching** | `@tanstack/react-query`                  | Use `useQuery` / `useMutation` for all API calls, backed by the `QueryClientProvider` in `src/renderer/src/App.tsx`.                    |
| **Routing**                | `react-router-dom`                       | Use `HashRouter`, `Route`, `Navigate`, `useNavigate`, and `ProtectedRoute` (`src/renderer/src/components/ProtectedRoute.tsx`).          |
| **Icons**                  | `lucide-react`                           | Use `lucide-react` for standard UI icons. For custom brand/Figma illustrations, import local SVGs from `src/renderer/src/assets/`.      |
| **Styling**                | `tailwindcss` (v4) + `@tailwindcss/vite` | Use Tailwind v4 utility classes and the `@theme` tokens in `src/renderer/src/assets/main.css`. Do not add a v3 `tailwind.config.js`.    |

---

## 2. API & Data Fetching Conventions (`axios` + `@tanstack/react-query`)

1. **API Client (`src/renderer/src/api/client.ts`)**:
   - `apiClient` is preconfigured with `baseURL` (`VITE_API_BASE_URL` or `https://oralia-dpms-backend.vercel.app/api/v1`).
   - Request interceptor automatically attaches `Authorization: Bearer <token>` from `localStorage` (`oralia_staff_token`).
   - Response interceptor automatically clears auth state and redirects to `#/login` on `401`.

2. **API Modules (`src/renderer/src/api/<domain>.api.ts`)**:
   - Group endpoint functions by domain (e.g. `auth.api.ts`, `patients.api.ts`, `appointments.api.ts`).
   - Always type request payloads and responses via `src/renderer/src/types/`.

```ts
// Example: src/renderer/src/api/patients.api.ts
import { apiClient } from './client'
import type { Patient } from '../types/patient'

export async function getPatients(): Promise<Patient[]> {
  const { data } = await apiClient.get<Patient[]>('/patients')
  return data
}
```

3. **React Query Hooks (`src/renderer/src/features/<feature>/` or `src/renderer/src/hooks/`)**:
   - Wrap `apiClient` calls in `useQuery` / `useMutation` rather than calling `apiClient` directly inside `useEffect`.
   - Invalidate relevant query keys on mutation success (`queryClient.invalidateQueries(...)`).

---

## 3. Routing & Auth Conventions (`react-router-dom`)

- Routes are declared in `src/renderer/src/App.tsx` inside `<HashRouter>` (required for Electron file-protocol compatibility).
- Authenticated screens MUST be nested under `<Route element={<ProtectedRoute />}>`.
- Use `useAuth()` from `src/renderer/src/hooks/useAuth.tsx` for `user`, `token`, `isAuthenticated`, `login`, and `logout`.

---

## 4. Design System & Styling (`tailwindcss` v4 + Figma `Oralia-DPMS`)

- **Figma Source:** `Oralia-DPMS` (`fileKey: Fz5sk1O43w34mWfp8kDV02`).
- **Theme Tokens (`src/renderer/src/assets/main.css`):**
  - Colors: `bg-mint` (`#ccfbf1`), `text-ink` (`#0f1f24`), `text-muted` (`#5b6b73`), `bg-app` (`#f7fafa`), `border-border` (`#eaf1f1`), `bg-card` (`#ffffff`), `bg-button` (`#08786e`), `text-deep` / `hover:bg-deep` (`#0f766e`).
  - Shadow: `shadow-card` (`0px 18px 48px 0px rgba(13, 38, 38, 0.08)`).
  - Font: `font-sans` (`Plus Jakarta Sans`, `Inter`, system sans-serif).
- **Shared Components:** Reuse `Button` (`src/renderer/src/components/Button.tsx`) and other primitives in `src/renderer/src/components/`.
- **Assets & CSP:** `src/renderer/index.html` enforces `img-src 'self' data:`. Always download Figma SVG/image assets locally into `src/renderer/src/assets/` and import them as ES modules—never reference remote Figma asset URLs.

---

## 5. Project Structure

```text
src/
├── main/                       # Electron main process
├── preload/                    # Electron preload scripts
└── renderer/
    ├── index.html              # Renderer HTML + CSP
    └── src/
        ├── api/                # Axios instance (client.ts) & domain API modules
        ├── assets/             # main.css (@theme tokens) & local SVG/image assets
        ├── components/         # Shared UI components (Button, ProtectedRoute, etc.)
        ├── features/           # Domain modules (analytics, appointments, patients, queue, ...)
        ├── hooks/              # Shared hooks (useAuth, etc.)
        ├── pages/              # Top-level route pages (LoginPage, DashboardPage, ...)
        ├── types/              # TypeScript interfaces
        ├── App.tsx             # QueryClientProvider, AuthProvider, HashRouter
        └── main.tsx            # React root mount
```

---

## 6. Verification Before Finishing Any Task

Always run from `frontend/`:

```bash
npm run build   # Runs typecheck:node, typecheck:web, and electron-vite build
npm run lint    # Runs eslint with Prettier rules
```
