/*
===============================================================================
  Member 4 Deliverable A: Read-Only SQL Views
  Project : E-Complaint & Mukhbir Authentication System (UET Lahore - IDS)
  Scope   : Strictly SELECT-only views (zero INSERT/UPDATE/DELETE/DDL on others' tables)
  Database: EComplaintMukhbirDb
===============================================================================
*/

USE EComplaintMukhbirDb;
GO

/*-----------------------------------------------------------------------------
  1. dbo.vw_FullCaseHistory
  Denormalized, read-only view joining Complaints with Areas, CrimeCategories,
  Users (Complainant, Mukhbir, VerifiedByMukhbir, PoliceOfficer user),
  ComplaintEvidence, MukhbirNotifications, FIRS, CaseSchedules, PoliceOfficers,
  and CaseReminders.
  Uses LEFT JOINs for optional/downstream tables so pending complaints without
  evidence, notifications, FIRs, schedules, or reminders still appear.
-----------------------------------------------------------------------------*/
CREATE OR ALTER VIEW dbo.vw_FullCaseHistory
AS
SELECT
    -- Core Complaint Fields
    c.ComplaintId,
    c.ComplainantId,
    comp.ClerkUserId                    AS ComplainantClerkUserId,
    comp.FullName                       AS ComplainantName,
    comp.Phone                          AS ComplainantPhone,
    comp.Email                          AS ComplainantEmail,
    c.AreaId,
    a.AreaName,
    a.StationName                       AS AreaStationName,
    a.StationAddress                    AS AreaStationAddress,
    c.CatId                             AS CategoryId,
    cc.CategoryName,
    cc.SeverityLevel,
    c.IncidentDateTime,
    c.Landmark,
    c.ChatSummary,
    c.Status                            AS ComplaintStatus,
    c.CreatedAt                         AS ComplaintCreatedAt,

    -- Derived lifecycle label aligned across Complaints, MukhbirNotifications, FIRS, CaseSchedules
    CASE
        WHEN EXISTS (
            SELECT 1
            FROM dbo.CaseSchedules cs_done
            INNER JOIN dbo.FIRS f_done ON f_done.FirId = cs_done.FirId
            WHERE f_done.ComplaintId = c.ComplaintId
              AND cs_done.CaseStatus = N'Completed'
        ) THEN N'Completed'
        WHEN f.FirId IS NOT NULL THEN N'Verified'
        WHEN EXISTS (
            SELECT 1
            FROM dbo.MukhbirNotifications mn_rej
            WHERE mn_rej.ComplaintId = c.ComplaintId
              AND mn_rej.ResponseStatus IN (N'Rejected', N'Flagged')
        ) THEN N'FalseReport'
        ELSE N'Pending'
    END                                 AS DerivedLifecycleStatus,

    -- Evidence Fields (optional 1-to-many)
    ce.EvidenceId,
    ce.FilePath                         AS EvidenceFilePath,
    ce.FileType                         AS EvidenceFileType,
    ce.UploadedAt                       AS EvidenceUploadedAt,

    -- Mukhbir Notification Fields (optional 1-to-many)
    mn.NotificationId,
    mn.MukhbirUserId,
    mu.ClerkUserId                      AS MukhbirClerkUserId,
    mu.FullName                         AS MukhbirName,
    mn.ResponseStatus                   AS MukhbirResponseStatus,
    mn.Remarks                          AS MukhbirRemarks,
    mn.RespondedAt                      AS MukhbirRespondedAt,
    mn.CreatedAt                        AS NotificationCreatedAt,

    -- FIR Fields (optional 1-to-1)
    f.FirId,
    f.FirNumber,
    f.VerifiedByMukhbirId,
    vmu.FullName                        AS VerifiedByMukhbirName,
    f.StationInstruction,
    f.RegisteredAt                      AS FirRegisteredAt,

    -- Case Schedule & Assigned Officer Fields (optional 1-to-many via FIRS)
    cs.ScheduleId,
    cs.AssignedOfficerId,
    po.UserId                           AS OfficerUserId,
    ou.ClerkUserId                      AS OfficerClerkUserId,
    ou.FullName                         AS OfficerName,
    po.BadgeNumber,
    po.Rank                             AS OfficerRank,
    COALESCE(po.StationName, a.StationName) AS StationName,
    cs.ScheduledDateTime,
    cs.Type                             AS ScheduleType,
    cs.CaseStatus,
    cs.CreatedAt                        AS ScheduleCreatedAt,

    -- Case Reminder Fields (optional 1-to-many via CaseSchedules)
    cr.ReminderId,
    cr.NextReminderAt,
    cr.Count                            AS ReminderCount,
    cr.Status                           AS ReminderStatus,
    cr.CreatedAt                        AS ReminderCreatedAt
FROM dbo.Complaints AS c
INNER JOIN dbo.Users AS comp
    ON comp.UserId = c.ComplainantId
INNER JOIN dbo.Areas AS a
    ON a.AreaId = c.AreaId
INNER JOIN dbo.CrimeCategories AS cc
    ON cc.CategoryId = c.CatId
LEFT JOIN dbo.ComplaintEvidence AS ce
    ON ce.ComplaintId = c.ComplaintId
LEFT JOIN dbo.MukhbirNotifications AS mn
    ON mn.ComplaintId = c.ComplaintId
LEFT JOIN dbo.Users AS mu
    ON mu.UserId = mn.MukhbirUserId
LEFT JOIN dbo.FIRS AS f
    ON f.ComplaintId = c.ComplaintId
LEFT JOIN dbo.Users AS vmu
    ON vmu.UserId = f.VerifiedByMukhbirId
LEFT JOIN dbo.CaseSchedules AS cs
    ON cs.FirId = f.FirId
LEFT JOIN dbo.PoliceOfficers AS po
    ON po.OfficerId = cs.AssignedOfficerId
LEFT JOIN dbo.Users AS ou
    ON ou.UserId = po.UserId
LEFT JOIN dbo.CaseReminders AS cr
    ON cr.ScheduleId = cs.ScheduleId;
GO

/*-----------------------------------------------------------------------------
  2. dbo.vw_StationKPIs
  Per-station (IsOverall = 0) and overall (IsOverall = 1) aggregate metrics.
  Uses separate grain-specific CTEs so multi-row JOINs (evidence/notifications/
  schedules) never inflate complaint or FIR counts.
  All divisions are guarded with NULLIF(..., 0) and COALESCE(..., 0).
-----------------------------------------------------------------------------*/
CREATE OR ALTER VIEW dbo.vw_StationKPIs
AS
WITH Stations AS (
    SELECT DISTINCT a.StationName
    FROM dbo.Areas AS a
),
ComplaintBase AS (
    SELECT
        c.ComplaintId,
        a.StationName,
        CASE WHEN f.FirId IS NOT NULL THEN 1 ELSE 0 END AS HasFir,
        CASE
            WHEN f.FirId IS NULL
             AND EXISTS (
                 SELECT 1
                 FROM dbo.MukhbirNotifications mn
                 WHERE mn.ComplaintId = c.ComplaintId
                   AND mn.ResponseStatus IN (N'Rejected', N'Flagged')
             )
            THEN 1
            ELSE 0
        END AS IsFalseReport
    FROM dbo.Complaints AS c
    INNER JOIN dbo.Areas AS a
        ON a.AreaId = c.AreaId
    LEFT JOIN dbo.FIRS AS f
        ON f.ComplaintId = c.ComplaintId
),
StationComplaintStats AS (
    SELECT
        cb.StationName,
        COUNT(*) AS TotalComplaints,
        SUM(cb.HasFir) AS VerifiedFirCount,
        SUM(cb.IsFalseReport) AS FalseReportCount
    FROM ComplaintBase AS cb
    GROUP BY cb.StationName
),
StationNotificationStats AS (
    SELECT
        a.StationName,
        AVG(
            CASE
                WHEN mn.RespondedAt IS NOT NULL AND mn.RespondedAt >= mn.CreatedAt
                THEN CAST(DATEDIFF(SECOND, mn.CreatedAt, mn.RespondedAt) AS FLOAT) / 60.0
            END
        ) AS AvgResponseMinutes
    FROM dbo.MukhbirNotifications AS mn
    INNER JOIN dbo.Complaints AS c
        ON c.ComplaintId = mn.ComplaintId
    INNER JOIN dbo.Areas AS a
        ON a.AreaId = c.AreaId
    GROUP BY a.StationName
),
StationScheduleStats AS (
    SELECT
        a.StationName,
        COUNT(*) AS TotalScheduledCases,
        SUM(CASE WHEN cs.CaseStatus = N'Pending' THEN 1 ELSE 0 END) AS PendingCasesCount,
        SUM(CASE WHEN cs.CaseStatus = N'Completed' THEN 1 ELSE 0 END) AS CompletedCasesCount
    FROM dbo.CaseSchedules AS cs
    INNER JOIN dbo.FIRS AS f
        ON f.FirId = cs.FirId
    INNER JOIN dbo.Complaints AS c
        ON c.ComplaintId = f.ComplaintId
    INNER JOIN dbo.Areas AS a
        ON a.AreaId = c.AreaId
    GROUP BY a.StationName
),
OverallComplaintStats AS (
    SELECT
        COUNT(*) AS TotalComplaints,
        SUM(cb.HasFir) AS VerifiedFirCount,
        SUM(cb.IsFalseReport) AS FalseReportCount
    FROM ComplaintBase AS cb
),
OverallNotificationStats AS (
    SELECT
        AVG(
            CASE
                WHEN mn.RespondedAt IS NOT NULL AND mn.RespondedAt >= mn.CreatedAt
                THEN CAST(DATEDIFF(SECOND, mn.CreatedAt, mn.RespondedAt) AS FLOAT) / 60.0
            END
        ) AS AvgResponseMinutes
    FROM dbo.MukhbirNotifications AS mn
),
OverallScheduleStats AS (
    SELECT
        COUNT(*) AS TotalScheduledCases,
        SUM(CASE WHEN cs.CaseStatus = N'Pending' THEN 1 ELSE 0 END) AS PendingCasesCount,
        SUM(CASE WHEN cs.CaseStatus = N'Completed' THEN 1 ELSE 0 END) AS CompletedCasesCount
    FROM dbo.CaseSchedules AS cs
)
-- Per-station rows
SELECT
    CAST(0 AS BIT)                                              AS IsOverall,
    s.StationName,
    COALESCE(scs.TotalComplaints, 0)                            AS TotalComplaints,
    COALESCE(scs.VerifiedFirCount, 0)                           AS VerifiedFirCount,
    CAST(
        COALESCE(
            CAST(scs.VerifiedFirCount AS FLOAT) * 100.0
            / NULLIF(scs.TotalComplaints, 0),
            0.0
        ) AS DECIMAL(5, 2)
    )                                                           AS VerifiedFirRatePercent,
    COALESCE(scs.FalseReportCount, 0)                           AS FalseReportCount,
    CAST(
        COALESCE(
            CAST(scs.FalseReportCount AS FLOAT) * 100.0
            / NULLIF(scs.TotalComplaints, 0),
            0.0
        ) AS DECIMAL(5, 2)
    )                                                           AS FalseReportRejectionRatePercent,
    CAST(COALESCE(sns.AvgResponseMinutes, 0.0) AS DECIMAL(10, 2))
                                                                AS AvgMukhbirResponseMinutes,
    CAST(COALESCE(sns.AvgResponseMinutes / 60.0, 0.0) AS DECIMAL(10, 2))
                                                                AS AvgMukhbirResponseHours,
    COALESCE(sss.TotalScheduledCases, 0)                        AS TotalScheduledCases,
    COALESCE(sss.PendingCasesCount, 0)                          AS PendingCasesCount,
    COALESCE(sss.CompletedCasesCount, 0)                        AS CompletedCasesCount,
    CAST(
        COALESCE(
            CAST(sss.CompletedCasesCount AS FLOAT) * 100.0
            / NULLIF(sss.TotalScheduledCases, 0),
            0.0
        ) AS DECIMAL(5, 2)
    )                                                           AS CaseCompletionRatePercent
FROM Stations AS s
LEFT JOIN StationComplaintStats AS scs
    ON scs.StationName = s.StationName
LEFT JOIN StationNotificationStats AS sns
    ON sns.StationName = s.StationName
LEFT JOIN StationScheduleStats AS sss
    ON sss.StationName = s.StationName

UNION ALL

-- Overall aggregate row across all stations
SELECT
    CAST(1 AS BIT)                                              AS IsOverall,
    N'All Stations'                                             AS StationName,
    COALESCE(ocs.TotalComplaints, 0)                            AS TotalComplaints,
    COALESCE(ocs.VerifiedFirCount, 0)                           AS VerifiedFirCount,
    CAST(
        COALESCE(
            CAST(ocs.VerifiedFirCount AS FLOAT) * 100.0
            / NULLIF(ocs.TotalComplaints, 0),
            0.0
        ) AS DECIMAL(5, 2)
    )                                                           AS VerifiedFirRatePercent,
    COALESCE(ocs.FalseReportCount, 0)                           AS FalseReportCount,
    CAST(
        COALESCE(
            CAST(ocs.FalseReportCount AS FLOAT) * 100.0
            / NULLIF(ocs.TotalComplaints, 0),
            0.0
        ) AS DECIMAL(5, 2)
    )                                                           AS FalseReportRejectionRatePercent,
    CAST(COALESCE(ons.AvgResponseMinutes, 0.0) AS DECIMAL(10, 2))
                                                                AS AvgMukhbirResponseMinutes,
    CAST(COALESCE(ons.AvgResponseMinutes / 60.0, 0.0) AS DECIMAL(10, 2))
                                                                AS AvgMukhbirResponseHours,
    COALESCE(oss.TotalScheduledCases, 0)                        AS TotalScheduledCases,
    COALESCE(oss.PendingCasesCount, 0)                          AS PendingCasesCount,
    COALESCE(oss.CompletedCasesCount, 0)                        AS CompletedCasesCount,
    CAST(
        COALESCE(
            CAST(oss.CompletedCasesCount AS FLOAT) * 100.0
            / NULLIF(oss.TotalScheduledCases, 0),
            0.0
        ) AS DECIMAL(5, 2)
    )                                                           AS CaseCompletionRatePercent
FROM OverallComplaintStats AS ocs
CROSS JOIN OverallNotificationStats AS ons
CROSS JOIN OverallScheduleStats AS oss;
GO
