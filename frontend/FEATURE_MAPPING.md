# Feature Mapping — Backend to Frontend

**Last updated:** 2026-12-26  
**Backend source of truth:** `backend/EComplaint.Api` and `database/`  
**Status legend:** `Implemented` = built against the real backend contract and checked by TypeScript, ESLint and a production build. `Not available in backend` = no API exists; the feature is documented, not faked.

> Every frontend feature below maps to a real endpoint or schema field. No mock data, fabricated statistics or simulated mutations exist in the frontend.

## 1. API surface mapping

| Backend functionality | API endpoint | Method | Frontend page / component | Status | Notes / role behavior |
|---|---|---|---|---|---|
| Current profile (auto-provisions Complainant) | `/api/me` | GET | `app/(workspace)/profile/page.tsx` → `components/account/profile-view.tsx`; `RequireAuth` / `RoleGate` / sidebar via `hooks/use-account.ts` | Implemented | Requires Clerk token. New Clerk accounts become Complainant automatically; inactive staff receive 403. Idempotent fallback for first-call provisioning. |
| Session profile sync | `/api/me/sync` | POST | `components/auth/session-sync.tsx` via `useMe` (used for login/sign-up provisioning), `components/auth/auth-sync-gate.tsx` | Implemented | Called on every signed-in session. Inserts Complainant only when missing; existing rows are returned unchanged. Workspace pages wait for it before loading role-scoped data. |
| Update own profile | `/api/me` | PUT | Profile → `ProfileForm` (CNIC, phone, area for complainants) | Implemented | `null` leaves unchanged, empty string clears CNIC/phone; area change only applies to Complainants; staff see a read-only notice. |
| Area lookup | `/api/areas` | GET | Profile (area select), File a complaint (area select) | Implemented | Live list from backend. |
| Crime category lookup | `/api/categories` | GET | File a complaint (category select with severity badge) | Implemented | Live list from backend. |
| File a complaint | `/api/complaints` | POST | `app/(workspace)/complaints/new/page.tsx` → `components/complaints/file-complaint-view.tsx` | Implemented | Complainant only (RoleGate). Validates incident time ≤ 5 minutes future, landmark ≤ 255, optional summary 10–8000 chars; success card shows complaint ID, status, notification ID, assigned Mukhbir and links to timeline. |
| Role-scoped dashboard sections | `/api/dashboard/sections` | GET | `app/(workspace)/dashboard/page.tsx` → `components/dashboard/dashboard-client.tsx`, `role-workspace.tsx` | Implemented | Bearer token attached; role resolved server-side. |
| Role-scoped summary cards | `/api/dashboard/summary-cards` | GET | Dashboard → `components/dashboard/summary-cards.tsx` | Implemented | Four role-specific cards. |
| Role-scoped charts | `/api/dashboard/charts` | GET | Dashboard → `components/dashboard/analytics-charts.tsx` | Implemented | Custom SVG donut/bar rendering; handles empty datasets. |
| Role-scoped complaint history | `/api/history` | GET | Dashboard recent activity; `app/(workspace)/complaints/page.tsx` → `components/complaints/complaints-view.tsx` | Implemented | Client-side search, lifecycle filter and pagination only; endpoint has no query parameters. |
| Complaint timeline and ownership check | `/api/history/complaints/{complaintId}/timeline` | GET | `app/(workspace)/complaints/[id]/page.tsx` → `components/complaints/complaint-detail-view.tsx` | Implemented | Handles invalid ID, 401, 403, 404 and network errors. |
| Officer station KPIs | `/api/kpis/station` | GET | Dashboard → `components/dashboard/kpi-panel.tsx` | Implemented | Requested only for the officer's own station; 403 for non-officers is tolerated by the composite dashboard query. |
| Overall KPI comparison | `/api/kpis/overall` | GET | Dashboard → `components/dashboard/kpi-panel.tsx` | Implemented | Requested only for PoliceOfficer; 403 for other roles is isolated as `kpiError`. |
| Active Mukhbir list (reference) | `/api/mukhbir/list` | GET | API layer only (`lib/api/operations.ts` keeps helper) | Implemented | Not used by the workbench because verification identity comes from the Clerk token. |
| Own Mukhbir notification queue and history | `/api/mukhbir/notifications` | GET | `app/(workspace)/verification/page.tsx` → `components/verification/verification-workbench.tsx` | Implemented | Mukhbir only (RoleGate). Pending queue and decision history split from the caller's own rows; no Mukhbir selector. |
| Legacy Mukhbir notifications by route ID | `/api/mukhbir/notifications/{mukhbirUserId}` | GET | — | Not used | Endpoint exists for compatibility but returns 403 unless the ID equals the signed-in Mukhbir; frontend never calls it. |
| Verify complaint / generate FIR or reject | `/api/mukhbir/verify` | POST | Verification → `VerifyDialog` (RHF + Zod, remarks ≥ 10 chars) and FIR receipt dialog | Implemented | Sends `{ notificationId, responseStatus, remarks }`; legacy `mukhbirUserId` omitted. Treats only `success: true` as success; 400 business payloads shown inline. |
| Tamper-lock diagnostic | `/api/mukhbir/test-tamper-lock/{complaintId}` | POST | Verification → decision history row action with warning confirmation and result dialog | Implemented | Mukhbir (or PoliceOfficer) only; reports `blockedByTrigger` and API message. |
| List own case schedules | `/api/CaseSchedule` | GET | `app/(workspace)/schedules/page.tsx` → `components/schedules/schedules-view.tsx` | Implemented | PoliceOfficer only (RoleGate). Table/cards, derived counts, local search/status filter and pagination. |
| Create a case schedule | `/api/CaseSchedule` | POST | Schedules → `ScheduleFormDialog` | Implemented | Sends `firId`, UTC ISO `scheduleDateTime`, `type`; server assigns the signed-in officer. FIR must belong to the officer's station area. Parses plain-text response. |
| Mark one schedule completed | `/api/CaseSchedule/{id}/complete` | PUT | Schedules → row action with confirmation `AlertDialog` | Implemented | Scoped to officer's own schedules; plain-text response surfaced in toast/error. |
| Mark pending schedules for an FIR completed | `/api/CaseSchedule/case/{firId}/complete` | PUT | Schedules → per-FIR "Complete FIR" action with confirmation | Implemented | Only shown on pending schedules; scoped to officer; plain-text response. |
| List own reminders | `/api/Reminder` | GET | `app/(workspace)/reminders/page.tsx` → `components/reminders/reminders-view.tsx` | Implemented | PoliceOfficer only (RoleGate); all-reminders tab with local text filter. |
| List own active reminders | `/api/Reminder/active` | GET | Reminders → active tab and derived counts | Implemented | Active list comes directly from endpoint. |
| Legacy active reminders by user | `/api/Reminder/active/{userId}` | GET | — | Not used | Endpoint returns 403 unless `userId` equals the signed-in officer; removed from UI. |
| Create reminder for own pending schedule | `/api/Reminder` | POST | Reminders → `ReminderFormDialog` | Implemented | Sends `scheduleId`, UTC ISO `nextReminderAt`; server derives officer from token and calls `dbo.AddCaseReminder`; surfaces API errors verbatim. |
| Mark reminder completed | `/api/Reminder/{id}/complete` | PUT | Reminders → row action with confirmation `AlertDialog` | Implemented | Calls `dbo.CompleteCaseReminder`; scoped to officer's schedules. |
| List own notifications | `/api/Notification` | GET | `app/(workspace)/notifications/page.tsx` → `components/notifications/notifications-view.tsx` | Implemented | DB-backed `dbo.AppNotifications`, scoped to signed-in user. |
| List own unread notifications | `/api/Notification/unread` | GET | Topbar `components/layout/notification-bell.tsx`; Notifications unread tab; sidebar badge | Implemented | Shared query keys; mark-read/delete invalidate bell, badge and inbox. |
| Mark notification read | `/api/Notification/{id}/read` | PUT | Notification row action and topbar popover action | Implemented | Own notifications only; plain-text response. |
| Delete notification | `/api/Notification/{id}` | DELETE | Notifications row action with confirmation `AlertDialog` | Implemented | Own notifications only; plain-text response. |

## 2. Authentication, roles and shell mapping

| Capability | Backend / source | Frontend implementation | Status |
|---|---|---|---|
| Clerk sign-in / sign-up | Clerk SDK + `.env.local` keys | `app/sign-in/[[...sign-in]]/page.tsx`, `app/sign-up/[[...sign-up]]/page.tsx`, `components/auth/auth-layout.tsx` | Implemented — all roles sign in; sign-up UI is complainant-focused, staff use assigned accounts. |
| Clerk token attachment | `[Authorize]` controllers + Clerk `getToken()` | `hooks/use-clerk-token.ts` (`useClerkToken`), shared `lib/api/client.ts` bearer header | Implemented on every API call; queries disabled while signed out. |
| Workspace auth gate | Token required for all controllers | `RequireAuth` wraps `/dashboard`, `/complaints`, `/complaints/new`, `/complaints/[id]`, `/profile`, `/verification`, `/schedules`, `/reminders`, `/notifications` | Implemented |
| Role-aware page gates | Server role checks return 403 | `RoleGate` (`components/shared/role-gate.tsx`) mirrors role scopes using `/api/me`: `/complaints/new` Complainant, `/verification` Mukhbir, `/schedules` and `/reminders` PoliceOfficer | Implemented |
| Role-aware navigation | `/api/me` role | `components/layout/navigation.ts` marks role-scoped items; sidebar filters via `useMe()`; breadcrumbs updated for new routes | Implemented |
| Signed-in user control / sign-out | Clerk | Topbar `components/layout/user-control.tsx` | Implemented |
| Notification bell | `/api/Notification/unread` | Topbar `NotificationBell` popover with read action | Implemented |
| Root-level not-found / error / loading UI | Next.js conventions | `app/not-found.tsx`, `app/error.tsx` (`retry`), `app/loading.tsx` | Implemented |

## 3. Not available in the backend (documented, not faked)

- Account provisioning/role assignment admin UI (seed `dbo.Users` and `dbo.PoliceOfficers` in SQL).
- Evidence upload, file download or serving.
- FIR and officer lookup endpoints (schedule creation needs a numeric FIR ID from the officer's station area).
- Complaint editing, withdrawal, deletion, or status changes beyond Mukhbir verify/reject.
- Area/category management endpoints.
- Schedule rescheduling, reassignment or deletion; reminder editing or deletion.
- Server-side search, filtering, sorting or pagination.
- Custom 2FA/OTP outside Clerk.
