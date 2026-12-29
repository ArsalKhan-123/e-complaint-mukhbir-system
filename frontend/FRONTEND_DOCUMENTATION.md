# Frontend Documentation — E-Complaint & Mukhbir System

**Last updated:** 2026-12-26  
**Location:** `frontend/`  
**Backend sources of truth:** `backend/EComplaint.Api/**` and `database/**`  
**Detailed backend analysis:** [`BACKEND_ANALYSIS.md`](./BACKEND_ANALYSIS.md)  
**Endpoint mapping:** [`FEATURE_MAPPING.md`](./FEATURE_MAPPING.md)

---

## 1. Overview

The frontend is a Next.js App Router application presenting the operational surfaces of the ASP.NET Core API:

- Public landing page describing the complaint journey, features and role access.
- Clerk-backed authentication for all roles; complainants self sign-up, while Mukhbir and Police Officer accounts are pre-seeded by an administrator in SQL.
- Shared workspace shell with role-aware navigation, collapsible desktop sidebar, mobile drawer, breadcrumbs, notification bell and Clerk user controls.
- Profile page (`/profile`) showing the live `/api/me` profile, allowing complainants to edit CNIC, phone and area.
- Role-aware dashboard with summary cards, charts, section workspace, recent activity and officer KPIs.
- Complaint history and chronological timeline (`/complaints`, `/complaints/[id]`).
- Complaint intake (`/complaints/new`) for Complainant accounts, wired to `POST /api/complaints`.
- Mukhbir verification workbench (`/verification`) bound to the signed-in Mukhbir's own queue.
- Officer case schedules (`/schedules`), follow-up reminders (`/reminders`), persistent per-user notifications (`/notifications`) and in-app documentation (`/docs`).

There are **no mock arrays, invented statistics, fake mutations or simulated successful responses**. Where the backend lacks a capability, the UI omits it and documents the gap instead of faking it.

---

## 2. Technology stack

| Concern | Choice |
|---|---|
| Framework | Next.js `16.4.6` (App Router, Turbopack build) |
| UI runtime | React `19.3.0`, TypeScript |
| Styling | Tailwind CSS v4 (`4.3.3`), dark tokens in `app/globals.css` |
| Component primitives | Local shadcn-style wrappers around Radix UI |
| Icons / animation | `lucide-react`, `motion` (`MotionConfig reducedMotion="user"`) |
| Forms / validation | React Hook Form + Zod via `@hookform/resolvers/zod` |
| Server state | TanStack Query v5 |
| Toasts | Sonner |
| Authentication | Clerk (`@clerk/nextjs`) |

---

## 3. Running the frontend

### Prerequisites

- Node.js/npm compatible with Next.js 16 and React 19.
- `frontend/.env.local` with:
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
  - `CLERK_SECRET_KEY`
  - `NEXT_PUBLIC_API_BASE_URL=http://localhost:5068`
  - `NEXT_PUBLIC_API_SYNC_ENABLED=false` (present but not read by the frontend)
- Running backend and SQL Server database (see `BACKEND_ANALYSIS.md`).

### Commands

```powershell
cd frontend
npm install
npm run dev        # http://localhost:3000
npm run lint
npx tsc --noEmit
npm run build
npm run start      # serves the production build
```

The API base URL comes from `NEXT_PUBLIC_API_BASE_URL` (fallback `http://localhost:5068`) and is shown read-only in the workspace footer. `.env.local` is never rendered, copied into docs or logged.

---

## 4. Routes

| Route | Access | Purpose | Main files |
|---|---|---|---|
| `/` | Public | Product overview, journey, role access and CTA | `app/page.tsx`, `components/landing/landing-page.tsx` |
| `/sign-in/[[...sign-in]]` | Public | Clerk sign-in for all roles | `app/sign-in/[[...sign-in]]/page.tsx`, `components/auth/auth-layout.tsx` |
| `/sign-up/[[...sign-up]]` | Public | Complainant-focused sign-up; staff are directed to assigned logins | `app/sign-up/[[...sign-up]]/page.tsx` |
| `/dashboard` | Signed in | Role-aware dashboard, cards, charts, sections, KPIs, recent history | `app/(workspace)/dashboard/page.tsx`, `components/dashboard/*` |
| `/complaints` | Signed in | Role-scoped complaint history, local search/filter/pagination, link to file complaint | `app/(workspace)/complaints/page.tsx`, `components/complaints/complaints-view.tsx` |
| `/complaints/new` | Signed in + Complainant (role gate) | Complaint intake form wired to `POST /api/complaints` | `app/(workspace)/complaints/new/page.tsx`, `components/complaints/file-complaint-view.tsx` |
| `/complaints/[id]` | Signed in | Complaint header, summary, timeline, FIR and evidence metadata | `app/(workspace)/complaints/[id]/page.tsx`, `components/complaints/complaint-detail-view.tsx` |
| `/profile` | Signed in | Live profile, CNIC/phone/area editing for complainants, read-only staff notice | `app/(workspace)/profile/page.tsx`, `components/account/profile-view.tsx` |
| `/verification` | Signed in + Mukhbir (role gate) | Own alert queue, decision history, verify/reject with remarks, FIR receipt, tamper diagnostic | `app/(workspace)/verification/page.tsx`, `components/verification/verification-workbench.tsx` |
| `/schedules` | Signed in + PoliceOfficer (role gate) | Own schedule list, creation against station FIR, single/FIR completion | `app/(workspace)/schedules/page.tsx`, `components/schedules/schedules-view.tsx` |
| `/reminders` | Signed in + PoliceOfficer (role gate) | Own all/active reminders, creation for own pending schedule, completion | `app/(workspace)/reminders/page.tsx`, `components/reminders/reminders-view.tsx` |
| `/notifications` | Signed in | Persistent per-user notification inbox: all/unread, mark read, delete | `app/(workspace)/notifications/page.tsx`, `components/notifications/notifications-view.tsx` |
| `/docs` | Signed in | Architecture, auth, endpoint map, role scopes, limitations, SQL prerequisites, run commands | `app/(workspace)/docs/page.tsx` |
| unknown | Public | Custom 404 | `app/not-found.tsx` |

`app/(workspace)/layout.tsx` wraps workspace routes in `AppShell`. `app/error.tsx` is a client error boundary using Next.js 16 `retry()`. `app/loading.tsx` provides a route loading indicator.

### Authentication gates

- `RequireAuth` (`components/shared/require-auth.tsx`) renders a skeleton while Clerk loads, a sign-in gate when signed out, and children when signed in. Every workspace page uses it because every backend controller is `[Authorize]`.
- `RoleGate` (`components/shared/role-gate.tsx`) reads `/api/me` and only mounts role-specific screens for allowed roles, mirroring server-side 403 enforcement. Disallowed roles see an explanatory card instead of API calls that would fail.
- All API hooks disable queries while signed out and attach the Clerk session token (`useClerkToken` → `useAuth().getToken()`).

---

## 5. Architecture

```text
frontend/
├─ app/
│  ├─ layout.tsx                 ClerkProvider, fonts, metadata, Providers
│  ├─ providers.tsx              QueryClientProvider, MotionConfig, TooltipProvider, Toaster
│  ├─ globals.css                Theme tokens, surfaces, animations, reduced motion
│  ├─ page.tsx                   Public landing route
│  ├─ error.tsx / loading.tsx / not-found.tsx
│  ├─ sign-in/[[...sign-in]]/    Clerk SignIn
│  ├─ sign-up/[[...sign-up]]/    Clerk SignUp
│  └─ (workspace)/
│     ├─ layout.tsx              AppShell wrapper
│     ├─ dashboard/              Role-aware dashboard
│     ├─ complaints/             History, new complaint, [id] timeline
│     ├─ profile/                Profile view/edit
│     ├─ verification/           Mukhbir verification workbench
│     ├─ schedules/              Officer case schedules
│     ├─ reminders/              Officer reminders
│     ├─ notifications/          Persistent notification inbox
│     └─ docs/                   In-app reference
├─ components/
│  ├─ account/                   Profile view/form
│  ├─ auth/                      Auth page layout
│  ├─ landing/                   Public landing page
│  ├─ layout/                    AppShell, sidebar/mobile nav, breadcrumbs, bell, user control, navigation.ts
│  ├─ shared/                    PageHeader, ErrorState/EmptyState, Notice, StatusBadge, RequireAuth, RoleGate
│  ├─ motion/                    FadeIn wrapper
│  ├─ dashboard/                 Summary cards, SVG charts, KPI panel, role workspace
│  ├─ complaints/                History list, file-complaint view, timeline detail
│  ├─ verification/              Verification workbench and dialogs
│  ├─ schedules/                 Schedule table/cards, form, confirmations
│  ├─ reminders/                 Reminder views, form, confirmations
│  ├─ notifications/             Inbox list and actions
│  └─ ui/                        Button, Card, Badge, Dialog, AlertDialog, Select, Tabs, etc.
├─ hooks/
│  ├─ use-clerk-token.ts         Shared Clerk token/loaded/signed-in helper
│  ├─ use-account.ts             useMe, useAreas, useCategories, useUpdateProfile
│  ├─ use-complaints.ts          useCreateComplaint
│  ├─ use-member4.ts             Dashboard composite, history, timeline
│  ├─ use-mukhbir.ts             Own notifications, verify mutation, tamper diagnostic
│  ├─ use-schedules.ts           Schedules list/create/complete mutations
│  ├─ use-reminders.ts           Reminder overview/create/complete
│  └─ use-notifications.ts       All/unread notifications, mark read, delete
├─ lib/
│  ├─ api/client.ts              Shared fetch wrapper, ApiError, error hints
│  ├─ api/account.ts             Profile/lookups calls
│  ├─ api/complaints.ts          Complaint intake call
│  ├─ api/member4.ts             Dashboard/history/KPI calls
│  ├─ api/operations.ts          Mukhbir, schedules, reminders, notifications calls
│  └─ utils.ts                   cn, date formatting, datetime-local conversion, labels
├─ types/
│  ├─ account.ts                 Profile, lookup, complaint request/response DTOs
│  ├─ member4.ts                 Dashboard, history, timeline, KPI DTOs
│  └─ operations.ts              Mukhbir, schedule, reminder, notification DTOs
├─ BACKEND_ANALYSIS.md
├─ FEATURE_MAPPING.md
└─ FRONTEND_DOCUMENTATION.md
```

### Data flow

1. A view calls a TanStack Query hook.
2. The hook resolves the Clerk token through `useClerkToken()` and calls a typed function in `lib/api/*.ts`.
3. `apiRequest()` in `lib/api/client.ts` prefixes the API base URL, adds `Authorization: Bearer <token>`, sends JSON bodies, uses `cache: "no-store"` for operational reads, parses JSON or plain text and converts non-2xx responses to `ApiError` using ProblemDetails `detail`/`message`/`title`/validation entries or raw plain text.
4. Queries render skeleton, error, empty and loaded states. Mutations invalidate affected query keys and surface the server's own message or error.
5. `Providers` sets TanStack Query to one retry for queries, no mutation retries, `refetchOnWindowFocus: false` and a 20-second stale time.

Notifications share query keys in `hooks/use-notifications.ts`, so the topbar bell, sidebar badge and inbox refresh together. Profile mutations invalidate `["me"]`; complaint creation invalidates history/dashboard queries.

---

## 6. Feature notes

### 6.1 Landing page (`/`)

Public product overview: complaint journey, capability cards, role cards (complainant includes filing complaints), access paths (complainant self sign-up vs assigned staff logins), verification note and CTAs. Technical detail lives on `/docs` and in markdown docs. No fabricated statistics or logos.

### 6.2 Authentication and role access

- `app/layout.tsx` wraps the app in `ClerkProvider` with dark theme vars, `signInUrl="/sign-in"`, `signUpUrl="/sign-up"`, `afterSignOutUrl="/"`.
- Sign-up UI is oriented to complainants; staff accounts are seeded ahead of time in `dbo.Users` (with `dbo.PoliceOfficers` rows for officers) and sign in only.
- `SessionSync` calls `POST /api/me/sync` for every signed-in Clerk session. A new account gets a `Complainant` row; an existing row is returned unchanged. `GET /api/me` remains an idempotent fallback. Staff accounts must be pre-linked; inactive profiles get 403.
- Clerk handles email verification; there is no custom OTP/2FA in this app or backend.
- Client-side role gates improve UX but the server remains the enforcement boundary; API calls carry only the Clerk token and never supply roles/identity in bodies.

### 6.3 Profile (`/profile`)

- Loads `GET /api/me` and shows user ID, role, email, CNIC, phone, area/station and (for officers) officer ID/badge/rank.
- Complainants can update CNIC, phone and area through `PUT /api/me` with lookups from `GET /api/areas`; blank inputs clear CNIC/phone.
- Staff roles see a read-only notice explaining that area is managed by the administrator in SQL.

### 6.4 Dashboard (`/dashboard`)

Composite query calls `GET /api/dashboard/sections`, `/summary-cards`, `/charts`, `/history`, and for PoliceOfficer `/kpis/station?stationName=...` and `/kpis/overall`. KPI failures for non-officers are isolated. Charts are custom responsive SVGs (donut and grouped bars) with accessible labels. Workspace sections filter already-fetched role-scoped history locally.

### 6.5 Complaints (`/complaints`, `/complaints/new`, `/complaints/[id]`)

- `/complaints` lists role-scoped history with count tiles, local search, lifecycle filter, pagination and links to timelines. Header includes a role-aware "File a complaint" button (shown for Complainant).
- `/complaints/new` is gated to Complainant. It loads areas and categories from the API, defaults area to the profile area, validates incident time (not more than 5 minutes future), landmark length and optional summary length, and submits ISO-8601 UTC to `POST /api/complaints`. The success result card shows complaint ID, status, area/category, notification ID and assigned Mukhbir, with a warning when no active Mukhbir was available, plus links to the timeline or to file another.
- `/complaints/[id]` renders the role/ownership-checked timeline: header badges, metadata, read-only summary, chronological events, FIR details, assigned officer and evidence metadata (no fake downloads). Handles invalid IDs and 403/404 states.

### 6.6 Verification workbench (`/verification`)

- Gated to Mukhbir. Loads the signed-in Mukhbir's own notifications via `GET /api/mukhbir/notifications`; no Mukhbir selector and no legacy route ID.
- Splits rows into Pending queue and Decision history.
- Verify/Reject opens a React Hook Form + Zod dialog requiring trimmed remarks of at least 10 characters (max 2,000), sending `{ notificationId, responseStatus, remarks }` to `POST /api/mukhbir/verify`.
- Only `success: true` is treated as success; HTTP 400 business payloads are shown inline. Verified complaints show a FIR receipt dialog (FIR number/ID, complaint ID, registration time, station instruction).
- Decision history shows remarks, response time, FIR number and a tamper diagnostic action; the diagnostic requires confirmation and reports `blockedByTrigger` with the API message.

### 6.7 Case schedules (`/schedules`)

- Gated to PoliceOfficer. Loads the signed-in officer's schedules via `GET /api/CaseSchedule`.
- Counts: total, pending, completed, distinct FIRs. Local search/status filter and pagination, desktop table and mobile cards.
- New schedule dialog asks for FIR ID, date/time (converted to UTC) and type (2–120 chars). `assignedOfficerId` is not sent; the server assigns the signed-in officer and rejects FIRs outside the officer's station area.
- Complete one (`PUT /api/CaseSchedule/{id}/complete`) and complete FIR (`PUT /api/CaseSchedule/case/{firId}/complete`) both confirm first and show the plain-text server response. No FIR lookup API exists, so a numeric FIR ID is required.

### 6.8 Reminders (`/reminders`)

- Gated to PoliceOfficer. Loads `GET /api/Reminder` and `GET /api/Reminder/active`; all rows belong to the signed-in officer.
- Counts: all, active, completed, schedules covered. Tabs for all/active, local filter, desktop table/mobile cards.
- New reminder dialog takes schedule ID and next reminder time (UTC ISO); `userId` is not sent. The server requires a Pending schedule assigned to the officer and calls `dbo.AddCaseReminder`.
- Complete calls `PUT /api/Reminder/{id}/complete` after confirmation.
- A notice explains that a hosted background worker polls due reminders every minute, advances reminder times and inserts persistent notifications into `dbo.AppNotifications`. The per-officer ID lookup card was removed because the API only allows the caller's own user ID.

### 6.9 Notifications (`/notifications`)

- Loads own persisted `GET /api/Notification` and `/unread`; tabs all/unread, counts, mark-read and delete with confirmation.
- Notices state rows live in `dbo.AppNotifications`, are scoped to the signed-in account and survive API restarts; the topbar bell and sidebar badge share the unread query.

### 6.10 Documentation (`/docs`)

In-app reference with architecture, auth/environment, endpoint → screen map, role scopes, server-side identity note, backend limitations, intentionally omitted features, SQL Server prerequisites and run commands.

---

## 7. API integration contract

| Situation | Handling |
|---|---|
| Network failure / API down | `ApiError` status `0` with connection guidance |
| ProblemDetails error | Prefers `detail`, then `message`, then `title`, then first validation error |
| Plain-text error | Raw body becomes error message |
| Plain-text success | `responseType: "text"` returns body for toasts |
| `POST /api/mukhbir/verify` HTTP 400 | Inline failure; only `success: true` accepted |
| Empty JSON body | Returns `undefined` |
| Unexpected non-JSON where JSON expected | `ApiError` with status and raw payload |
| Validation error | RHF + Zod field messages, `aria-invalid`/`aria-describedby` |
| Abort/cancellation | Re-thrown; TanStack Query cancels cleanly |

Endpoint-to-file mapping is in [`FEATURE_MAPPING.md`](./FEATURE_MAPPING.md); backend contracts/limitations are in [`BACKEND_ANALYSIS.md`](./BACKEND_ANALYSIS.md).

---

## 8. Design and accessibility

- **Theme:** near-black base `#09090b`, surfaces `#111114`/`#16161b`, subtle borders, violet accent, green/amber/red states, Geist Sans/Mono.
- **Layout:** collapsible desktop sidebar, mobile drawer, sticky glass topbar, responsive grids and table→card fallbacks.
- **States:** skeletons, empty states, error states with retry, inline form failures, Sonner toasts, pending buttons.
- **Accessibility:** semantic landmarks/headings/tables, labelled controls with error associations, `aria-current`/`aria-pressed`, focus-visible rings, Radix dialogs/tabs/select/tooltip, `role="status"`/`role="alert"` regions, SVG `role="img"` labels, reduced-motion support.

---

## 9. Backend prerequisites and known limits

The frontend assumes the backend from `backend/EComplaint.Api` is running with:

- `ConnectionStrings:DefaultConnection` pointing to `EComplaintMukhbirDb` and `Clerk:Issuer` matching the frontend Clerk instance.
- `CLERK_SECRET_KEY` in the API environment for Clerk directory lookups during profile sync.
- Database scripts applied: `database/schema.sql` (11 tables), `Member4_Views.sql`, `triggers.sql`, `stored_procedures.sql` (`AddCaseReminder`, `CompleteCaseReminder`, `ProcessDueCaseReminders`), and seed data for areas, categories and official accounts.

No API exists for: account provisioning/admin UI, evidence upload/download, FIR/officer lookups, complaint editing/deletion, area/category management, schedule rescheduling/reassignment/deletion, reminder editing/deletion, server-side search/filter/sort/pagination, or custom 2FA. These are documented, not faked.

The two SQL query errors discovered in `Services/HistoryAndAnalyticsService.cs` (complainant summary cards and charts) were fixed in the backend source and validated against the database.

---

## 10. Verification

Commands run from `frontend/`:

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | Passed |
| Lint | `npm run lint` | Passed (zero errors, zero warnings) |
| Production build | `npm run build` | Passed; 14 routes compiled (`/`, `/_not-found`, `/dashboard`, `/complaints`, `/complaints/new`, `/complaints/[id]`, `/profile`, `/verification`, `/schedules`, `/reminders`, `/notifications`, `/docs`, `/sign-in/[[...sign-in]]`, `/sign-up/[[...sign-up]]`) |
| Route smoke test | HTTP requests to running Next.js dev server on `http://localhost:3000` | All app routes returned HTTP 200; unknown route returned 404 |
| Backend health | `http://localhost:5068` | OpenAPI 200; `/api/me` without token 401; startup log clean with database connected and reminder worker started |
| Environmental preservation | `frontend/.env.local` | Unchanged |

### What can and cannot be verified without a browser session

- Verified locally: type-checking, linting, production build, public/static routes, backend startup and unauthenticated `401` on `/api/me`, backend SQL fixes via direct queries and OpenAPI availability.
- Not fully automatable here: interactive Clerk sign-in, role-specific API success flows and mutations inside the browser. These paths are implemented against source-verified contracts and require real signed-in Clerk accounts (Complainant, Mukhbir, PoliceOfficer) to exercise end-to-end.

---

## 11. Manual test checklist

1. Start the backend with `CLERK_SECRET_KEY` set and the frontend with `npm run dev`.
2. Sign up as a new user; confirm `/api/me` provisioned a Complainant and `/profile` shows the profile.
3. As Complainant: update CNIC/phone/area, file a complaint on `/complaints/new` (check validation and success card), open its timeline and verify it appears in `/complaints`.
4. As another role: visit `/complaints/new` and confirm the role gate (no API call).
5. As Mukhbir: open `/verification`, confirm only own alerts appear, verify with valid remarks and see FIR receipt; reject another; run tamper diagnostic on a completed complaint.
6. As PoliceOfficer: on `/schedules` create a schedule for a station FIR, complete one and complete a FIR; on `/reminders` create a reminder for your pending schedule and complete it; confirm `/notifications` receives persistent entries after the background poll.
7. Confirm sidebar items are role-filtered, notification bell count updates on read/delete, and `/docs` matches backend behavior.
