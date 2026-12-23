# Member 4 Documentation — Cross-System Record History, Polymorphic Dashboards & KPI Analytics

**Project:** E-Complaint & Mukhbir Authentication System (UET Lahore, Institute of Data Science)  
**Scope:** Strictly read-only (`SELECT`-only SQL views, parameterized ADO.NET queries, polymorphic role dashboards, complaint timelines, station KPIs, and Next.js dashboard UI).

---

## 1. File Inventory

### SQL (`database/`)
- [`database/Member4_Views.sql`](database/Member4_Views.sql) — Idempotent `CREATE OR ALTER VIEW` definitions for `dbo.vw_FullCaseHistory` and `dbo.vw_StationKPIs`.
- [`database/Member4_ViewTests.sql`](database/Member4_ViewTests.sql) — Read-only `SELECT` verification queries for both views.

### C# Backend (`backend/EComplaint.Api/`)
- **Models:**
  - `Models/User.cs` — Abstract base domain class with `abstract IReadOnlyList<DashboardSectionDto> GetDashboardSections()`.
  - `Models/Complainant.cs` — Overrides `GetDashboardSections()` for Citizen Complainants.
  - `Models/Mukhbir.cs` — Adds `AreaId` and overrides `GetDashboardSections()` for area-scoped Mukhbirs.
  - `Models/PoliceOfficer.cs` — Adds `OfficerId`, `BadgeNumber`, `Rank`, `StationName`, `AreaId` and overrides `GetDashboardSections()` for Police Officers.
- **DTOs (immutable records):**
  - `DTOs/DashboardSectionDto.cs`
  - `DTOs/DashboardSectionsResponseDto.cs`
  - `DTOs/DashboardSummaryCardDto.cs`
  - `DTOs/ChartDataDto.cs`
  - `DTOs/HistoryItemDto.cs`
  - `DTOs/ComplaintTimelineDto.cs`
  - `DTOs/StationKpiDto.cs`
- **Services & Controllers:**
  - `Services/IHistoryAndAnalyticsService.cs`
  - `Services/HistoryAndAnalyticsService.cs`
  - `Controllers/HistoryController.cs`
  - `Program.cs` — Registers `IHistoryAndAnalyticsService` -> `HistoryAndAnalyticsService` in DI.

### Next.js Frontend (`frontend/`)
- `types/member4.ts` — TypeScript interfaces matching all backend DTOs.
- `lib/api/member4.ts` — Typed `GET` API client sending Clerk `Authorization: Bearer <token>`.
- `hooks/useMember4Dashboard.ts` — React hooks (`useMember4Dashboard`, `useComplaintTimeline`) using `@clerk/nextjs` `useAuth()`.
- `components/dashboard/StatusBadge.tsx` — Status pill component.
- `components/dashboard/SummaryCardsGrid.tsx` — Role summary metric cards.
- `components/dashboard/AnalyticsChartsGrid.tsx` — Responsive SVG/Tailwind donut & bar charts.
- `components/dashboard/StationKpiPanel.tsx` — Station vs Overall KPI comparison panel.
- `components/dashboard/HistorySectionList.tsx` — Dynamic section renderer driven by `GetDashboardSections()`.
- `components/dashboard/ComplaintTimelineView.tsx` — Vertical chronological complaint timeline with evidence links.
- `components/dashboard/DashboardClient.tsx` — Main dashboard client shell.
- `app/dashboard/page.tsx` — Dashboard page route (`/dashboard`).
- `app/dashboard/complaints/[id]/page.tsx` — Complaint timeline page route (`/dashboard/complaints/[id]`).

### Documentation
- `ASSUMPTIONS.md`
- `Member4_README.md`

---

## 2. SQL Views Explained

1. **`dbo.vw_FullCaseHistory`**
   - Joins `Complaints` with `Users` (Complainant), `Areas`, `CrimeCategories`, and uses `LEFT JOIN`s for `ComplaintEvidence`, `MukhbirNotifications` (+ Mukhbir `Users`), `FIRS` (+ verifying Mukhbir `Users`), `CaseSchedules`, `PoliceOfficers` (+ Officer `Users`), and `CaseReminders`.
   - Pending complaints without evidence, FIRs, or schedules still appear.
   - Exposes filtering keys (`ComplainantId`, `AreaId`, `MukhbirUserId`, `OfficerUserId`, `StationName`, `AreaStationName`) and computes `DerivedLifecycleStatus`.
2. **`dbo.vw_StationKPIs`**
   - Uses separate grain-scoped CTEs (`ComplaintBase`, `StationComplaintStats`, `StationNotificationStats`, `StationScheduleStats` and `Overall*` equivalents) so 1-to-many joins never inflate complaint or FIR counts.
   - Returns one row per station (`IsOverall = 0`) plus one system-wide aggregate row (`IsOverall = 1`, `StationName = 'All Stations'`).
   - Computes:
     - `TotalComplaints`, `VerifiedFirCount`, `VerifiedFirRatePercent`
     - `FalseReportCount`, `FalseReportRejectionRatePercent`
     - `AvgMukhbirResponseMinutes`, `AvgMukhbirResponseHours` (ignoring rows with `RespondedAt IS NULL`)
     - `TotalScheduledCases`, `PendingCasesCount`, `CompletedCasesCount`, `CaseCompletionRatePercent`
   - All divisions are guarded with `NULLIF(..., 0)` and `COALESCE(..., 0)` so zero-row stations return `0` instead of `NULL` or divide-by-zero errors.

---

## 3. API Endpoints (`HistoryController`)

All endpoints require `[Authorize]` (Clerk JWT) and resolve the acting user from `dbo.Users` via the JWT `sub` / `NameIdentifier` claim.

| Method & Route | Roles | Description |
|---|---|---|
| `GET /api/dashboard/sections` | All active roles | Calls `user.GetDashboardSections()` polymorphically and returns role sections + profile metadata. |
| `GET /api/dashboard/summary-cards` | All active roles | Returns 4 role-scoped summary cards. |
| `GET /api/dashboard/charts` | All active roles | Returns chart datasets (status mix, category counts, monthly trends). |
| `GET /api/history` | All active roles | Returns history scoped to the caller (`Complainant` own, `Mukhbir` area + own log, `PoliceOfficer` assigned/station). |
| `GET /api/history/complaints/{complaintId}/timeline` | Authorized for complaint | Returns ordered `ComplaintTimelineDto` (`403` if unauthorized, `404` if missing). |
| `GET /api/kpis/station` | `PoliceOfficer` only | Returns `StationKpiDto` for the officer's own station (`403` for other roles or cross-station queries). |
| `GET /api/kpis/overall` | `PoliceOfficer` only | Returns overall `StationKpiDto` (`403` for non-officers). |

### Example Request & Response

```http
GET /api/dashboard/sections HTTP/1.1
Host: localhost:5068
Authorization: Bearer <clerk_jwt_token>
```

```json
{
  "userId": 12,
  "fullName": "Inspector Bilal Ahmed",
  "role": "PoliceOfficer",
  "areaId": 1,
  "stationName": "Gulberg Police Station",
  "badgeNumber": "LHR-4021",
  "sections": [
    {
      "key": "assigned-cases",
      "title": "Assigned Cases",
      "description": "Review FIRs and case schedules assigned to you and your station.",
      "route": "/dashboard?section=assigned-cases"
    },
    {
      "key": "station-kpis",
      "title": "Station KPIs",
      "description": "Analyze FIR conversion rate, false report rejections, and Mukhbir response metrics.",
      "route": "/dashboard?section=station-kpis"
    }
  ]
}
```

---

## 4. OOP Principles Demonstrated (Lab Viva Notes)

1. **Abstraction:**
   - `User` is an `abstract class` defining the abstract contract `GetDashboardSections()` without a concrete default body.
   - `IHistoryAndAnalyticsService` abstracts read-only SQL/ADO.NET data access behind an interface consumed by `HistoryController`.
2. **Inheritance:**
   - `Complainant`, `Mukhbir`, and `PoliceOfficer` inherit common identity fields (`UserId`, `ClerkUserId`, `FullName`, `CNIC`, `Phone`, `Email`, `Role`, `IsActive`, `CreatedAt`) from `User` and add role-specific fields (`AreaId`, `BadgeNumber`, `Rank`, `StationName`).
3. **Polymorphism:**
   - `HistoryController.GetDashboardSections` holds a base `User` reference (`User userRef = currentUser!;`) and invokes `userRef.GetDashboardSections()`. At runtime, C# dispatches to `Complainant.GetDashboardSections()`, `Mukhbir.GetDashboardSections()`, or `PoliceOfficer.GetDashboardSections()` without `switch`/`if` chains on role strings.
4. **Encapsulation:**
   - Domain properties use read-only getters (`{ get; }`), DTOs are immutable `sealed record` types, and SQL connection/parameter/DBNull handling is hidden inside private helper methods (`MapUserFromReader`, `AggregateHistoryItems`, `BuildComplaintTimeline`, `GetStringOrNull`, etc.) in `HistoryAndAnalyticsService`.

---

## 5. How to Run & Test

1. **Database:** Execute `database/schema.sql`, seed data, then execute `database/Member4_Views.sql` and `database/Member4_ViewTests.sql` in SSMS / `sqlcmd`.
2. **Backend:** Configure `ConnectionStrings:DefaultConnection` in `backend/EComplaint.Api/appsettings.Development.json`, ensure Module 1's Clerk JWT authentication is wired in `Program.cs`, and run:
   ```powershell
   dotnet build backend/EComplaint.Api/EComplaint.Api.csproj
   dotnet run --project backend/EComplaint.Api/EComplaint.Api.csproj
   ```
3. **Frontend:** Ensure Node.js and `npm install` are run in `frontend/`, set `NEXT_PUBLIC_API_BASE_URL=http://localhost:5068` and Clerk keys in `.env.local`, then run:
   ```powershell
   npm run lint
   npx tsc --noEmit
   npm run dev
   ```
