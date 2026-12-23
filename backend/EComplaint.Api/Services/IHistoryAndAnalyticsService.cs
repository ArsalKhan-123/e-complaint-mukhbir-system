using EComplaint.Api.DTOs;
using EComplaint.Api.Models;

namespace EComplaint.Api.Services;

/// <summary>
/// Read-only service contract for Member 4's cross-system record history,
/// polymorphic dashboards, and station KPI analytics.
/// Demonstrates <b>Abstraction</b> by decoupling controllers from ADO.NET SQL queries.
/// </summary>
public interface IHistoryAndAnalyticsService
{
    /// <summary>
    /// Resolves an active SQL <c>dbo.Users</c> record (plus <c>dbo.PoliceOfficers</c> metadata when applicable)
    /// into its concrete polymorphic <see cref="User"/> subclass using the authenticated Clerk user ID.
    /// </summary>
    Task<User?> ResolveUserByClerkIdAsync(string clerkUserId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns full complaint, FIR, evidence, schedule, and reminder history strictly for the given complainant.
    /// </summary>
    Task<IReadOnlyList<HistoryItemDto>> GetComplainantHistoryAsync(
        int complainantUserId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns area-scoped complaint history and the Mukhbir's own verification notification log.
    /// </summary>
    Task<IReadOnlyList<HistoryItemDto>> GetMukhbirHistoryAsync(
        int mukhbirUserId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns assigned cases and station-scoped case schedule history for the given police officer.
    /// </summary>
    Task<IReadOnlyList<HistoryItemDto>> GetOfficerHistoryAsync(
        int officerUserId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns the chronological timeline for a complaint after verifying the requesting user is authorized.
    /// </summary>
    Task<ComplaintTimelineResult> GetComplaintTimelineAsync(
        int complaintId,
        int requestingUserId,
        string role,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns the chronological timeline for a complaint using an already-resolved <see cref="User"/> instance.
    /// </summary>
    Task<ComplaintTimelineResult> GetComplaintTimelineAsync(
        int complaintId,
        User requestingUser,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Reads station-specific KPI aggregates from <c>dbo.vw_StationKPIs</c>.
    /// </summary>
    Task<StationKpiDto?> GetStationKpisAsync(
        string stationName,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Reads overall system-wide KPI aggregates from <c>dbo.vw_StationKPIs</c>.
    /// </summary>
    Task<StationKpiDto?> GetOverallKpisAsync(CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns role-scoped summary cards for the authenticated user's dashboard.
    /// </summary>
    Task<IReadOnlyList<DashboardSummaryCardDto>> GetDashboardSummaryCardsAsync(
        int userId,
        string role,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns role-scoped chart datasets derivable from existing database tables.
    /// </summary>
    Task<IReadOnlyList<ChartDataDto>> GetChartDataAsync(
        int userId,
        string role,
        CancellationToken cancellationToken = default);
}
