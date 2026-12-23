/*
===============================================================================
  Member 4 Deliverable A (Verification): Read-Only View Test Queries
  Project : E-Complaint & Mukhbir Authentication System (UET Lahore - IDS)
  Purpose : Sample SELECT queries to verify dbo.vw_FullCaseHistory and
            dbo.vw_StationKPIs without mutating any data.
===============================================================================
*/

USE EComplaintMukhbirDb;
GO

-- 1. Verify both views exist in metadata
SELECT
    v.name AS ViewName,
    v.create_date,
    v.modify_date
FROM sys.views AS v
WHERE v.name IN (N'vw_FullCaseHistory', N'vw_StationKPIs')
ORDER BY v.name;
GO

-- 2. Inspect full denormalized case history (all complaints including pending ones)
SELECT TOP (50)
    ComplaintId,
    ComplainantId,
    ComplainantName,
    AreaId,
    AreaName,
    StationName,
    CategoryName,
    SeverityLevel,
    ComplaintStatus,
    DerivedLifecycleStatus,
    EvidenceId,
    EvidenceFilePath,
    NotificationId,
    MukhbirUserId,
    MukhbirName,
    MukhbirResponseStatus,
    MukhbirRespondedAt,
    FirNumber,
    FirRegisteredAt,
    ScheduleId,
    AssignedOfficerId,
    OfficerName,
    BadgeNumber,
    ScheduledDateTime,
    CaseStatus,
    ReminderId,
    NextReminderAt,
    ReminderStatus
FROM dbo.vw_FullCaseHistory
ORDER BY ComplaintCreatedAt DESC, ComplaintId DESC;
GO

-- 3. Filter case history by Complainant UserId (example: @ComplainantId = 1)
SELECT DISTINCT
    ComplaintId,
    AreaName,
    CategoryName,
    ComplaintStatus,
    DerivedLifecycleStatus,
    FirNumber,
    CaseStatus,
    ComplaintCreatedAt
FROM dbo.vw_FullCaseHistory
WHERE ComplainantId = 1
ORDER BY ComplaintCreatedAt DESC;
GO

-- 4. Filter case history by Mukhbir AreaId or MukhbirUserId (example: @AreaId = 1, @MukhbirUserId = 2)
SELECT
    ComplaintId,
    AreaName,
    CategoryName,
    DerivedLifecycleStatus,
    NotificationId,
    MukhbirResponseStatus,
    MukhbirRemarks,
    MukhbirRespondedAt
FROM dbo.vw_FullCaseHistory
WHERE AreaId = 1
   OR MukhbirUserId = 2
ORDER BY ComplaintCreatedAt DESC;
GO

-- 5. Filter case history by Police Officer StationName / OfficerUserId
SELECT
    ComplaintId,
    FirNumber,
    StationName,
    OfficerName,
    BadgeNumber,
    ScheduleId,
    ScheduleType,
    ScheduledDateTime,
    CaseStatus
FROM dbo.vw_FullCaseHistory
WHERE StationName IS NOT NULL
ORDER BY ScheduledDateTime ASC;
GO

-- 6. Inspect per-station KPIs and overall KPI summary
SELECT
    IsOverall,
    StationName,
    TotalComplaints,
    VerifiedFirCount,
    VerifiedFirRatePercent,
    FalseReportCount,
    FalseReportRejectionRatePercent,
    AvgMukhbirResponseMinutes,
    AvgMukhbirResponseHours,
    TotalScheduledCases,
    PendingCasesCount,
    CompletedCasesCount,
    CaseCompletionRatePercent
FROM dbo.vw_StationKPIs
ORDER BY IsOverall ASC, StationName ASC;
GO

-- 7. Cross-check overall KPI totals against base tables
SELECT
    (SELECT COUNT(*) FROM dbo.Complaints) AS RawComplaintCount,
    (SELECT COUNT(*) FROM dbo.FIRS) AS RawFirCount,
    (SELECT COUNT(*) FROM dbo.CaseSchedules WHERE CaseStatus = N'Pending') AS RawPendingSchedules,
    (SELECT COUNT(*) FROM dbo.CaseSchedules WHERE CaseStatus = N'Completed') AS RawCompletedSchedules;
GO
