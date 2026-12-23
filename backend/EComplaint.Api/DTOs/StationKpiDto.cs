namespace EComplaint.Api.DTOs;

/// <summary>
/// Read-only station or overall KPI metrics mapped from <c>dbo.vw_StationKPIs</c>.
/// Demonstrates <b>Encapsulation</b> via immutable record properties.
/// </summary>
public sealed record StationKpiDto(
    bool IsOverall,
    string StationName,
    int TotalComplaints,
    int VerifiedFirCount,
    decimal VerifiedFirRatePercent,
    int FalseReportCount,
    decimal FalseReportRejectionRatePercent,
    decimal AvgMukhbirResponseMinutes,
    decimal AvgMukhbirResponseHours,
    int TotalScheduledCases,
    int PendingCasesCount,
    int CompletedCasesCount,
    decimal CaseCompletionRatePercent);
