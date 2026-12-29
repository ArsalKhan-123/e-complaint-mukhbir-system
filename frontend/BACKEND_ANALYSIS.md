# Backend Analysis — E-Complaint & Mukhbir System

**Last updated:** 2026-12-26  
**Sources of truth:** `backend/EComplaint.Api/**` and `database/**`  
**Scope:** Analysis of the checked-in and running ASP.NET Core backend that the frontend is wired to.

> Where the project brief and the code differ, this document follows the code. Missing capabilities are recorded under **Backend limitations**, not simulated in the frontend.

---

## 1. What the backend is

`backend/EComplaint.Api` is an ASP.NET Core Web API targeting `net10.0`. It uses `Microsoft.Data.SqlClient` (ADO.NET) directly against SQL Server (`EComplaintMukhbirDb`) through `DatabaseConnectionFactory`. There is no Entity Framework or generic repository layer; controllers expose services, and services issue SQL directly.

The backend currently provides:

1. **Account and profile APIs** (`AccountController`, `UserAccountService`, `ClerkDirectoryService`) — `/api/me`, `/api/me/sync`, `/api/me` update, plus `/api/areas` and `/api/categories` lookups.
2. **Complaint intake** (`ComplaintsController`, `ComplaintService`) — complainant-only complaint creation with area/category validation and least-loaded area Mukhbir routing.
3. **Role-aware dashboards, history and KPIs** (`HistoryController`, `HistoryAndAnalyticsService`) — summary cards, charts, history, per-complaint timeline, station KPIs and overall KPIs.
4. **Mukhbir verification and FIR generation** (`MukhbirFirController`, `MukhbirFirService`) — own notification queue, verify/reject with mandatory remarks, FIR creation, and a tamper-lock diagnostic.
5. **Case schedules** (`CaseScheduleController`, `CaseScheduleService`) — officer-scoped schedule list, creation against FIRs at the officer's station, single completion and FIR-wide completion.
6. **Case reminders** (`ReminderController`, `ReminderService`) — officer-scoped list/active list, creation for the officer's pending schedules, and completion via stored procedures.
7. **Persistent notifications** (`NotificationController`, `NotificationService`) — per-user rows in `dbo.AppNotifications` with read/delete actions.
8. **Background reminder worker** (`ReminderBackgroundService`) — hosted service that polls due reminders every minute through `dbo.ProcessDueCaseReminders` and creates notifications.
9. A leftover `WeatherForecastController` template endpoint that the frontend does not use.

It does **not** expose account provisioning/admin APIs, evidence upload/download, FIR/officer lookup endpoints, complaint editing/deletion, or schedule/reminder editing/deletion.

---

## 2. Project structure

| Path | Role |
|---|---|
| `Program.cs` | Host startup, Clerk JWT bearer authentication, CORS, service registration, hosted reminder worker, OpenAPI in Development, startup DB probe. |
| `Controllers/AccountController.cs` | `/api/me`, `/api/me/sync`, `PUT /api/me`, `/api/areas`, `/api/categories`; all `[Authorize]`. |
| `Controllers/ComplaintsController.cs` | `POST /api/complaints`; `[Authorize]`, Complainant only. |
| `Controllers/HistoryController.cs` | Dashboard sections/cards/charts, history, timeline, station/overall KPIs; all `[Authorize]`, role-scoped. |
| `Controllers/MukhbirFirController.cs` | Mukhbir list/notifications/verify/tamper diagnostic; `[Authorize]`. |
| `Controllers/CaseScheduleController.cs` | Schedule list/create/complete; `[Authorize]`, PoliceOfficer only. |
| `Controllers/ReminderController.cs` | Reminder list/active/create/complete; `[Authorize]`, PoliceOfficer only. |
| `Controllers/NotificationController.cs` | Own notifications: list, unread, mark read, delete; `[Authorize]`. |
| `Services/UserAccountService.cs` | Resolves the Clerk subject against `dbo.Users`, auto-provisions Complainant accounts, updates allowed profile fields. |
| `Services/ClerkDirectoryService.cs` | Uses `CLERK_SECRET_KEY` to look up Clerk names/emails during provisioning/sync. |
| `Services/ComplaintService.cs` | Validates intake, inserts `dbo.Complaints`, assigns least-loaded active area Mukhbir and creates `dbo.MukhbirNotifications` row. |
| `Services/HistoryAndAnalyticsService.cs` | Role-scoped ADO.NET queries and DTO mapping; includes the two SQL query fixes for complainant summary cards and charts. |
| `Services/MukhbirFirService.cs` | Verification transaction, FIR insertion (`FIR-{year}-{complaintId:D3}`), own notification reads, tamper diagnostic. |
| `Services/CaseScheduleService.cs` | Officer-scoped schedule queries and completion operations. |
| `Services/ReminderService.cs` | Officer-scoped reminder operations calling `dbo.AddCaseReminder`, `dbo.CompleteCaseReminder` and `dbo.ProcessDueCaseReminders`. |
| `Services/NotificationService.cs` | DB-backed notifications using `dbo.AppNotifications`, filtered by `UserId`. |
| `Services/ReminderBackgroundService.cs` | Hosted one-minute poller for due reminders. |
| `Services/HistoryAndAnalyticsService` DTOs / `DTOs/*.cs` | Account, complaint, dashboard, history, timeline, chart and KPI records. |
| `Repositories/DatabaseConnectionFactory.cs` | Reads `ConnectionStrings:DefaultConnection` and creates `SqlConnection`. |
| `database/schema.sql` | 11 tables: `Areas`, `Users`, `PoliceOfficers`, `CrimeCategories`, `Complaints`, `ComplaintEvidence`, `MukhbirNotifications`, `FIRS`, `CaseSchedules`, `CaseReminders`, `AppNotifications`. |
| `database/Member4_Views.sql` | `dbo.vw_FullCaseHistory` and `dbo.vw_StationKPIs`. |
| `database/triggers.sql` | Mukhbir caps and completed-complaint lock trigger. |
| `database/stored_procedures.sql` | `dbo.AddCaseReminder`, `dbo.CompleteCaseReminder`, `dbo.ProcessDueCaseReminders`. |
| `database/seed_official_accounts.sql`, `sample_data.sql` | Seed/helper scripts for areas, categories and accounts. |

---

## 3. Authentication, identity and CORS

- Every controller is decorated with `[Authorize]`; `/api/me` without a valid Clerk bearer token returns `401`.
- `Program.cs` configures JWT bearer authentication against the Clerk issuer (`Clerk:Issuer`, RS256 OIDC metadata). It maps `sub` to `ClaimTypes.NameIdentifier` and validates issuer and lifetime (audience validation is disabled for Clerk session tokens).
- Controllers derive the Clerk subject from the validated token and resolve the active `dbo.Users` row; client-supplied user IDs are ignored or rejected. Roles come from `dbo.Users.Role` (`Complainant`, `Mukhbir`, `PoliceOfficer`).
- `UserAccountService` auto-provisions a `Complainant` row on first `GET /api/me` or `POST /api/me/sync` when no `dbo.Users` row exists. Staff accounts must be seeded in advance; inactive or unlinked accounts receive `403`.
- `CLERK_SECRET_KEY` is read from the environment for Clerk Backend API directory lookups. If unavailable, profile sync falls back to claims/defaults.
- CORS policy `Frontend` allows `http://localhost:3000` and `http://127.0.0.1:3000` by default (configurable through `Cors:AllowedOrigins`).
- OpenAPI is mapped only in Development.

---

## 4. Endpoint contracts

All success bodies use ASP.NET Core default camelCase JSON unless noted as plain text.

### Account and lookups (`AccountController`)

| Endpoint | Methods | Scope / notes |
|---|---|---|
| `GET /api/me` | GET | Any authenticated account. Auto-provisions Complainant if missing. Returns `UserProfileDto` (`userId`, `clerkUserId`, `fullName`, `cnic`, `phone`, `email`, `role`, `isActive`, `createdAt`, `areaId`, `areaName`, `stationName`, `stationAddress`, `officerId`, `badgeNumber`, `rank`). |
| `POST /api/me/sync` | POST | Same profile resolution; called by the frontend on every signed-in session. Inserts a Complainant row only when missing and returns existing rows unchanged (no profile overwrite from Clerk). |
| `PUT /api/me` | PUT | Updates `cnic`, `phone`, `areaId`. `null` leaves a field unchanged; empty string clears CNIC/phone. `areaId` is applied for Complainant accounts only. Errors use ProblemDetails. |
| `GET /api/areas` | GET | Lookup list (`areaId`, `areaName`, `stationName`, `stationAddress`). |
| `GET /api/categories` | GET | Lookup list (`categoryId`, `categoryName`, `severityLevel`). |

### Complaint intake (`ComplaintsController`)

| Endpoint | Methods | Scope / notes |
|---|---|---|
| `POST /api/complaints` | POST | Complainant only. Body: `areaId`, `categoryId`, `incidentDateTime`, `landmark?`, `chatSummary?`. Validates area/category existence, rejects incident times more than 5 minutes in the future (UTC), landmark ≤ 255 chars, summary (when present) 10–8000 chars. Stores `Pending`, routes to least-loaded active area Mukhbir by creating `dbo.MukhbirNotifications`, returns `201` with `ComplaintCreatedDto` (`complaintId`, `status`, `notificationId`, `assignedMukhbirUserId`, `assignedMukhbirName`, `areaName`, `categoryName`, `incidentDateTime`, `createdAt`). If no active Mukhbir exists, complaint is saved with null notification assignment. |

### Dashboards, history and KPIs (`HistoryController`)

All require `[Authorize]`; results are filtered to the caller's role and scope.

| Endpoint | Notes |
|---|---|
| `GET /api/dashboard/sections` | Role-specific workspace sections. |
| `GET /api/dashboard/summary-cards` | Role-specific summary cards. |
| `GET /api/dashboard/charts` | Role-specific chart datasets. |
| `GET /api/history` | Role-scoped complaint history rows. |
| `GET /api/history/complaints/{complaintId}/timeline` | Role/ownership-checked timeline; returns `403` outside scope and `404` when missing. |
| `GET /api/kpis/station?stationName=` | PoliceOfficer only and only for the officer's own station; otherwise `403`. |
| `GET /api/kpis/overall` | PoliceOfficer only; otherwise `403`. |

### Mukhbir verification (`MukhbirFirController`)

| Endpoint | Notes |
|---|---|
| `GET /api/mukhbir/list` | Lists active Mukhbirs for operational reference; identity for actions still comes from the token. |
| `GET /api/mukhbir/notifications` | Mukhbir only. Returns the signed-in Mukhbir's own notifications (`GetPendingNotificationsAsync`) ordered pending first; includes complaint/area/remarks/FIR fields. |
| `GET /api/mukhbir/notifications/{mukhbirUserId}` | Legacy compatibility route; Mukhbir only and the route ID must equal the caller's `UserId` (otherwise `403`). |
| `POST /api/mukhbir/verify` | Mukhbir only. Body: `notificationId`, `responseStatus` (`Verified`/`Rejected`), `remarks` (≥ 10 chars). `mukhbirUserId` is accepted as a legacy optional field but ignored in favour of the token identity. Returns `{ success, message, fir }`; business failures return `400` with `{ success: false, message }`. Verified complaints create an FIR (`FIR-{year}-{complaintId:D3}`) and station instruction; rejected complaints close as false reports without an FIR; already-processed alerts are rejected. |
| `POST /api/mukhbir/test-tamper-lock/{complaintId}` | Mukhbir or PoliceOfficer only. Attempts to overwrite `ChatSummary` to confirm the completed-complaint lock trigger; reports `{ blockedByTrigger, message }`. |

### Case schedules (`CaseScheduleController`)

PoliceOfficer only; all operations are scoped to the signed-in officer.

| Endpoint | Notes |
|---|---|
| `GET /api/CaseSchedule` | Returns only the signed-in officer's schedules. |
| `POST /api/CaseSchedule` | Body: `firId`, `scheduleDateTime`, `type`; `assignedOfficerId` is optional and only accepted when it matches the officer's own `OfficerId`. FIR must belong to the officer's station area. Returns plain text `"Schedule added successfully."` |
| `PUT /api/CaseSchedule/{id}/complete` | Completes one schedule owned by the signed-in officer; plain text. |
| `PUT /api/CaseSchedule/case/{firId}/complete` | Completes pending schedules for the case owned by the signed-in officer; plain text. |

### Reminders (`ReminderController`)

PoliceOfficer only; scoped to the signed-in officer.

| Endpoint | Notes |
|---|---|
| `GET /api/Reminder` | Officer's reminders. |
| `GET /api/Reminder/active` | Officer's active reminders. |
| `GET /api/Reminder/active/{userId}` | Legacy route; returns `403` unless route `userId` equals the signed-in user's `UserId`. |
| `POST /api/Reminder` | Body: `scheduleId`, `nextReminderAt` (`userId` ignored/derived from token). Requires a pending schedule assigned to the officer and calls `dbo.AddCaseReminder`. Returns plain text. |
| `PUT /api/Reminder/{id}/complete` | Completes an active reminder belonging to the officer's schedules via `dbo.CompleteCaseReminder`; plain text. |

### Notifications (`NotificationController`)

Any authenticated active account; each user sees and mutates only their own rows in `dbo.AppNotifications`.

| Endpoint | Notes |
|---|---|
| `GET /api/Notification` | Own notifications, newest first. |
| `GET /api/Notification/unread` | Own unread notifications. |
| `PUT /api/Notification/{id}/read` | Marks own notification read; plain text. |
| `DELETE /api/Notification/{id}` | Deletes own notification; plain text. |

---

## 5. Background processing and SQL

- `ReminderBackgroundService` is registered with `AddHostedService` and runs every minute. It calls `dbo.ProcessDueCaseReminders`, which processes due active reminders, advances the next reminder time and inserts persistent rows into `dbo.AppNotifications` for the assigned officer. Notifications therefore survive API restarts.
- `database/schema.sql` creates the 11 domain tables including `dbo.AppNotifications` (`NotificationId`, `UserId`, `ReminderId`, `Message`, `IsRead`, `CreatedAt`).
- `database/stored_procedures.sql` now defines `AddCaseReminder`, `CompleteCaseReminder` and `ProcessDueCaseReminders`.
- `database/triggers.sql` enforces Mukhbir caps and locks completed complaints against mutation.
- The two SQL bugs previously observed in `HistoryAndAnalyticsService` (complainant summary cards and complainant charts) are fixed with CTEs (`ComplaintRows`, `ComplaintLifecycle`).

---

## 6. Backend limitations (intentional boundaries)

No API exists for:

- Admin provisioning or role/area management for Mukhbir/PoliceOfficer accounts (must be seeded in SQL).
- FIR or officer lookup lists (schedule creation requires a numeric FIR ID).
- Evidence upload, download or serving.
- Complaint editing, withdrawal, deletion, or status changes beyond Mukhbir verify/reject.
- Area or crime category management.
- Schedule rescheduling, reassignment or deletion; reminder editing or deletion.
- Server-side search, filtering, sorting or pagination on history/schedules/reminders/notifications.
- Custom 2FA/OTP outside Clerk.

---

## 7. Running the backend locally

From `backend/EComplaint.Api`:

```powershell
$env:CLERK_SECRET_KEY = "<value from frontend/.env.local>"
dotnet run --launch-profile http
```

The API listens on `http://localhost:5068` (see `Properties/launchSettings.json`). Requirements:

- `ConnectionStrings:DefaultConnection` points at `EComplaintMukhbirDb` (default: local SQL Server with trusted connection).
- `Clerk:Issuer` must match the Clerk instance used by the frontend.
- Apply `database/schema.sql`, `Member4_Views.sql`, `triggers.sql`, `stored_procedures.sql`, then seed areas/categories/official accounts.

Startup probes the database and logs `[DATABASE] Connected to EComplaintMukhbirDb successfully.` when reachable.
