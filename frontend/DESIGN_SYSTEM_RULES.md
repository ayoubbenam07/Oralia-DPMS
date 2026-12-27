# Oralia DPMS — Design System Rules

> Generated for `Oralia-DPMS` (`fileKey: Fz5sk1O43w34mWfp8kDV02`, Electron + React 19 + TypeScript + Vite + Tailwind CSS v4).
>
> **Source verification note:** During pre-flight setup, the `figma-dev-mode-mcp-server` Starter plan tool-call limit was reached. All tokens, component patterns, and screen rules below are verified directly against `frontend/AGENTS.md`, `frontend/src/renderer/src/assets/main.css`, `frontend/src/renderer/src/components/`, and the exported Figma prototype screens in `prototype/D1.png`–`D9b.png`.

---

## 1. Token Definitions (`src/renderer/src/assets/main.css`)

Tokens use Tailwind CSS v4 `@theme` CSS custom properties. **Never hardcode hex colors or add a v3 `tailwind.config.js`.**

| Token | Value | Usage |
| --- | --- | --- |
| `--color-app` | `#f7fafa` | Page & sidebar background (`bg-app`) |
| `--color-card` | `#ffffff` | Card, drawer, and modal surface (`bg-card`) |
| `--color-border` | `#eaf1f1` | Card hairlines, dividers, default input borders (`border-border`) |
| `--color-ink` | `#0f1f24` | Primary headings & body text (`text-ink`) |
| `--color-muted` | `#5b6b73` | Secondary labels, subtitles, table headers (`text-muted`) |
| `--color-button` | `#08786e` | Primary CTA fill (`bg-button`) |
| `--color-deep` | `#0f766e` | Primary hover, active links, focus rings (`text-deep`, `hover:bg-deep`) |
| `--color-mint` | `#ccfbf1` | Selected calendar day, active pill, brand badge (`bg-mint`) |
| `--color-tint` | `#f2fbf9` | Soft row hover, subtle highlight surface (`bg-tint`) |
| `--color-teal` | `#14b8a6` | Accent highlights (`text-teal`) |
| `--color-action` | `#0d9488` | Active notification/status indicator (`bg-action`) |
| `--color-new-tint` / `--color-violet` | `#f4eefe` / `#7c3aed` | New-patient indicators |
| `--color-amber` / `--color-amber-text` | `#fff7e7` / `#885507` | Leave/closure days (`Congé`), caution states |
| `--color-rose` / `--color-red-text` / `--color-danger` | `#fff1f3` / `#a61b40` / `#e11d48` | Medical alerts, double-booking conflict boxes, validation errors |

### Typography & Elevation
- **Font family:** `--font-sans` (`Plus Jakarta Sans`, `Inter`, system sans-serif).
- **Page title (`h1`):** `text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink`
- **Section title (`h2`):** `text-[20px] font-bold leading-[28px] text-ink`
- **Body / table row:** `text-[15px] leading-[22px]` (`font-semibold` for patient names, `tabular-nums` for times/dates)
- **Subtitles / metadata:** `text-[13px] leading-[18px]`
- **Elevation:** `shadow-soft` for cards (`rounded-[24px] bg-card p-6 shadow-soft`), `shadow-card` for drawers/modals/popovers.

---

## 2. Shared Component Library (`src/renderer/src/components/`)

Always reuse existing primitives instead of duplicating markup:
- `Button` (`variant`: `'primary' | 'secondary' | 'ghost' | 'danger'`, `size`: `'md' | 'sm'`, `loading`)
- `DatePicker` & `TimePicker` (`JJ/MM/AAAA` and `HH:MM` manual entry masks — **rule §7.3: never auto-suggest or pre-fill a date**)
- `Input`, `Select`, `Checkbox`, `RadioGroup`, `Toggle`
- `SlideOverDrawer` (`550px` right slide-over drawer with `bg-ink/18` backdrop)
- `ModalDialog`
- `StatusPill` (`teal`, `violet`, `amber`, `rose`, `neutral`), `Badge`, `AvatarBadge`
- `Banner`, `Toast`, `EmptyState`, `ErrorState`, `NoPermission`, `OfflineBanner`, `Skeleton`
- `AppShell` + `Sidebar` (driven exclusively by `src/renderer/src/lib/navigation.ts`)

---

## 3. Frameworks, State & API Rules

- **HTTP Client:** `apiClient` from `src/renderer/src/api/client.ts` only. Never call `fetch()` directly.
- **Server State:** `@tanstack/react-query` hooks in `src/renderer/src/features/<domain>/use*Queries.ts`.
- **Client / Demo Sync State:** `useClinicStore()` in `src/renderer/src/hooks/useClinicStore.tsx`.
- **Auth & RBAC:** `useAuth()` (`src/renderer/src/hooks/useAuth.tsx`) and `can(role, zone)` (`src/renderer/src/lib/permissions.ts`).
- **Routing:** `<HashRouter>` inside `src/renderer/src/App.tsx`; authenticated routes nested under `<ProtectedRoute />`.
- **Navigation:** Register nav items only in `src/renderer/src/lib/navigation.ts`—never hardcode items in `Sidebar.tsx`.

---

## 4. Assets, Icons & CSP

- **Icons:** `lucide-react` exclusively for standard UI icons.
- **Brand SVGs:** Local imports from `src/renderer/src/assets/` (`trace-tooth.svg`, etc.).
- **CSP (`src/renderer/index.html`):** `img-src 'self' data:` — never reference remote Figma asset URLs.

---

## 5. Calendar & Appointment Domain Rules (D1–D9)

1. **Algerian Clinic Week:** Weeks run **Saturday (`Sam.`) through Friday (`Ven.`)**.
2. **Weekly Holidays:** **Friday (`Ven.`) and Sunday (`Dim.`)** are closed (`Fermé`) and cannot be booked.
3. **Exceptional Closures / Annual Leave:** Highlighted in `bg-amber` (`Congé`, e.g., `30/11`–`03/12/2026`); booking on closure dates is blocked with clear inline guidance and links to **D9 (`Fermeture exceptionnelle`)**.
4. **Manual Date & Time Entry (§7.3):** Appointment dates (`JJ/MM/AAAA`) and times (`HH:MM`) are entered manually following the dentist's instruction (1 day to 1 month out). Never auto-fill or auto-suggest a date when opening `Fixer un rendez-vous` (D4).
5. **No Double-Booking (D4b):** Attempting to book an already-occupied date + exact time slot routes to **D4b (`Ce créneau est déjà pris`)** showing the conflicting patient and a `Modifier ma saisie` button returning to edit mode.
6. **40% New-Patient Target:** Daily views display the new-patient quota pill (`10 nouveaux / 24 · cible 40 %`).
7. **Role Permissions:**
   - `DENTIST`, `RECEPTIONIST`, `INFORMATICIENNE`: Can view D1–D9, book manually (D4), check in arrivals (D5), manage cancellations/waitlist/closures per clinic matrix (`announcements_publish` for Dentist & Informaticienne).
   - `ASSISTANT`: Can inspect D1–D3, D5, D7–D9 in read-only mode (`Préparation fauteuil · Lecture seule`); booking, cancellation, and rescheduling mutations are disabled/hidden.
