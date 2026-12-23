# Member 4 — Assumptions & Dependencies

This document records schema mappings, unmerged dependencies from other team members, and local environment assumptions discovered while implementing Member 4 (*Cross-System Record History, Polymorphic Dashboards & KPI Analytics*).

## 1. Database Schema & Status Mapping (`database/schema.sql`)

1. **Lifecycle Status Values**:
   - The proposal mentions `Pending`, `Verified`, `FalseReport`, `Completed`.
   - The actual `database/schema.sql` defines:
     - `dbo.Complaints.Status`: `CHECK (Status IN (N'Pending', N'Complete'))`
     - `dbo.MukhbirNotifications.ResponseStatus`: `CHECK (ResponseStatus IN (N'Pending', N'Verified', N'Rejected', N'Flagged'))`
     - `dbo.CaseSchedules.CaseStatus`: `CHECK (CaseStatus IN (N'Pending', N'Completed'))`
   - **Mapping used in `dbo.vw_FullCaseHistory` & `dbo.vw_StationKPIs`**:
     - Raw `Complaints.Status` is exposed as `ComplaintStatus`.
     - `DerivedLifecycleStatus` is computed as:
       - `Completed`: at least one `CaseSchedules` row for the complaint's FIR has `CaseStatus = 'Completed'`
       - `Verified`: an `FIRS` record exists for the complaint
       - `FalseReport`: no `FIRS` record exists and at least one `MukhbirNotifications` row has `ResponseStatus IN ('Rejected', 'Flagged')`
       - `Pending`: otherwise
     - In `vw_StationKPIs`, `VerifiedFirCount` counts distinct `FIRS` rows and `FalseReportCount` counts complaints without an FIR that have a `Rejected` or `Flagged` Mukhbir notification.
2. **Station & Officer Linkage**:
   - `dbo.FIRS` does not store `StationName` or `AssignedOfficerId` directly.
   - `StationName` is resolved from `dbo.Areas.StationName` (for station-level complaint/KPI grouping) and `COALESCE(po.StationName, a.StationName)` in `vw_FullCaseHistory`.
   - Assigned officer identity (`OfficerId`, `UserId`, `BadgeNumber`, `Rank`) is joined through `dbo.CaseSchedules.AssignedOfficerId -> dbo.PoliceOfficers`.
3. **Case Completion Timestamp**:
   - `dbo.CaseSchedules` has `CreatedAt` and `ScheduledDateTime`, without a separate `CompletedAt` column. When `CaseStatus = 'Completed'`, the timeline builder uses `ScheduledDateTime` (falling back to `ScheduleCreatedAt`) as the completion event timestamp.
4. **Empty Seed/Proc/Trigger Scripts**:
   - `database/sample_data.sql`, `database/stored_procedures.sql`, and `database/triggers.sql` are currently empty (0 bytes) on `main`. Views were written strictly against `database/schema.sql`.

## 2. Backend Dependencies (Modules 1–3)

1. **Domain User Hierarchy**:
   - `Models/User.cs`, `Models/Complainant.cs`, `Models/Mukhbir.cs`, and `Models/PoliceOfficer.cs` did not exist in `backend/EComplaint.Api/` yet.
   - Member 4 created these minimal read-only OOP domain classes matching `dbo.Users` and `dbo.PoliceOfficers` so `User.GetDashboardSections()` demonstrates real runtime polymorphism. Other members may extend these classes without altering `GetDashboardSections()`.
2. **Clerk JWT Authentication & CORS (Module 1)**:
   - `Program.cs` currently calls `app.UseAuthorization()` without `AddAuthentication()` / `AddJwtBearer(...)` or CORS policy registration.
   - `HistoryController` decorates all endpoints with `[Authorize]` and extracts `ClerkUserId` from the `sub` / `ClaimTypes.NameIdentifier` claim, then looks up the active user in `dbo.Users`.
   - Module 1 must register Clerk JWT Bearer validation and `app.UseAuthentication()` (plus CORS for the Next.js origin) in `Program.cs` before `[Authorize]` endpoints can validate live Clerk tokens.
3. **Database Connection String**:
   - `appsettings.json` and `appsettings.Development.json` do not contain `ConnectionStrings:DefaultConnection` yet; per root `README.md`, each developer supplies it locally in `appsettings.Development.json`.

## 3. Frontend Dependencies

1. **Clerk Provider (Module 1)**:
   - `frontend/app/layout.tsx` does not yet wrap `{children}` with `<ClerkProvider>`. Member 4 hooks (`useMember4Dashboard`, `useComplaintTimeline`) call `useAuth()` from `@clerk/nextjs`, assuming Module 1 configures `<ClerkProvider>` and Clerk environment variables.
2. **Chart Components**:
   - `frontend/node_modules` is not installed and `recharts` is not in `package.json`. Member 4 implemented zero-dependency responsive SVG + Tailwind charts (`AnalyticsChartsGrid.tsx`) compatible with React 19 and Next.js 16 without adding external peer-dependency risk.
3. **API Base URL**:
   - `frontend/lib/api/member4.ts` reads `NEXT_PUBLIC_API_BASE_URL` and defaults to `http://localhost:5068` (matching `backend/EComplaint.Api/Properties/launchSettings.json`).
