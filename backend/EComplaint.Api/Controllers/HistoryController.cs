using System.Security.Claims;
using EComplaint.Api.DTOs;
using EComplaint.Api.Models;
using EComplaint.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Controllers;

/// <summary>
/// Read-only API controller for Member 4's role-based dashboards, record histories,
/// complaint timelines, and station KPI analytics.
/// All user identity and role checks are resolved from the authenticated Clerk session
/// mapped to <c>dbo.Users</c> — never from client-supplied user IDs or roles.
/// </summary>
[ApiController]
[Authorize]
[Route("api")]
public sealed class HistoryController : ControllerBase
{
    private readonly IHistoryAndAnalyticsService _historyService;
    private readonly UserAccountService _accountService;
    private readonly ILogger<HistoryController> _logger;

    public HistoryController(
        IHistoryAndAnalyticsService historyService,
        UserAccountService accountService,
        ILogger<HistoryController> logger)
    {
        _historyService = historyService ?? throw new ArgumentNullException(nameof(historyService));
        _accountService = accountService ?? throw new ArgumentNullException(nameof(accountService));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    /// <summary>
    /// Returns polymorphic dashboard sections for the currently authenticated user.
    /// Calls <see cref="Models.User.GetDashboardSections"/> on a base <see cref="Models.User"/> reference.
    /// </summary>
    [HttpGet("dashboard/sections")]
    [ProducesResponseType(typeof(DashboardSectionsResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetDashboardSections(CancellationToken cancellationToken)
    {
        var (currentUser, errorResult) = await ResolveAuthenticatedUserAsync(cancellationToken);
        if (errorResult is not null)
        {
            return errorResult;
        }

        // Polymorphic dispatch on abstract User reference
        User userRef = currentUser!;
        IReadOnlyList<DashboardSectionDto> sections = userRef.GetDashboardSections();

        var officer = userRef as PoliceOfficer;
        var mukhbir = userRef as Mukhbir;
        var complainant = userRef as Complainant;

        var response = new DashboardSectionsResponseDto(
            UserId: userRef.UserId,
            FullName: userRef.FullName,
            Role: userRef.Role,
            AreaId: mukhbir?.AreaId ?? officer?.AreaId ?? complainant?.AreaId,
            StationName: officer?.StationName,
            BadgeNumber: officer?.BadgeNumber,
            Sections: sections);

        return Ok(response);
    }

    /// <summary>
    /// Returns role-scoped summary cards for the currently authenticated user.
    /// </summary>
    [HttpGet("dashboard/summary-cards")]
    [ProducesResponseType(typeof(IReadOnlyList<DashboardSummaryCardDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetSummaryCards(CancellationToken cancellationToken)
    {
        var (currentUser, errorResult) = await ResolveAuthenticatedUserAsync(cancellationToken);
        if (errorResult is not null)
        {
            return errorResult;
        }

        try
        {
            var cards = await _historyService.GetDashboardSummaryCardsAsync(
                currentUser!.UserId,
                currentUser.Role,
                cancellationToken);
            return Ok(cards);
        }
        catch (SqlException ex)
        {
            return DatabaseProblem(ex);
        }
    }

    /// <summary>
    /// Returns role-scoped chart datasets for the currently authenticated user.
    /// </summary>
    [HttpGet("dashboard/charts")]
    [ProducesResponseType(typeof(IReadOnlyList<ChartDataDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetCharts(CancellationToken cancellationToken)
    {
        var (currentUser, errorResult) = await ResolveAuthenticatedUserAsync(cancellationToken);
        if (errorResult is not null)
        {
            return errorResult;
        }

        try
        {
            var charts = await _historyService.GetChartDataAsync(
                currentUser!.UserId,
                currentUser.Role,
                cancellationToken);
            return Ok(charts);
        }
        catch (SqlException ex)
        {
            return DatabaseProblem(ex);
        }
    }

    /// <summary>
    /// Returns role-aware record history strictly filtered to the authenticated user's scope.
    /// </summary>
    [HttpGet("history")]
    [ProducesResponseType(typeof(IReadOnlyList<HistoryItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetMyHistory(CancellationToken cancellationToken)
    {
        var (currentUser, errorResult) = await ResolveAuthenticatedUserAsync(cancellationToken);
        if (errorResult is not null)
        {
            return errorResult;
        }

        try
        {
            IReadOnlyList<HistoryItemDto> history = currentUser switch
            {
                Complainant c => await _historyService.GetComplainantHistoryAsync(c.UserId, cancellationToken),
                Mukhbir m => await _historyService.GetMukhbirHistoryAsync(m.UserId, cancellationToken),
                PoliceOfficer o => await _historyService.GetOfficerHistoryAsync(o.UserId, cancellationToken),
                _ => Array.Empty<HistoryItemDto>()
            };

            return Ok(history);
        }
        catch (SqlException ex)
        {
            return DatabaseProblem(ex);
        }
    }

    /// <summary>
    /// Returns the ordered event timeline for a specific complaint if the authenticated user is authorized.
    /// </summary>
    [HttpGet("history/complaints/{complaintId:int}/timeline")]
    [ProducesResponseType(typeof(ComplaintTimelineDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetComplaintTimeline(
        int complaintId,
        CancellationToken cancellationToken)
    {
        var (currentUser, errorResult) = await ResolveAuthenticatedUserAsync(cancellationToken);
        if (errorResult is not null)
        {
            return errorResult;
        }

        try
        {
            var result = await _historyService.GetComplaintTimelineAsync(
                complaintId,
                currentUser!,
                cancellationToken);

            return result.Status switch
            {
                TimelineLookupStatus.Found => Ok(result.Timeline),
                TimelineLookupStatus.NotFound => Problem(
                    title: "Complaint not found",
                    detail: $"No complaint with ID {complaintId} was found.",
                    statusCode: StatusCodes.Status404NotFound),
                TimelineLookupStatus.Forbidden => Problem(
                    title: "Access denied",
                    detail: "You are not authorized to view the timeline for this complaint.",
                    statusCode: StatusCodes.Status403Forbidden),
                _ => Problem(
                    title: "Unexpected lookup outcome",
                    statusCode: StatusCodes.Status500InternalServerError)
            };
        }
        catch (SqlException ex)
        {
            return DatabaseProblem(ex);
        }
    }

    /// <summary>
    /// Returns KPI metrics for the authenticated Police Officer's assigned station.
    /// Restricted strictly to the <c>PoliceOfficer</c> role and that officer's own station.
    /// </summary>
    [HttpGet("kpis/station")]
    [ProducesResponseType(typeof(StationKpiDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetStationKpis(
        [FromQuery] string? stationName,
        CancellationToken cancellationToken)
    {
        var (currentUser, errorResult) = await ResolveAuthenticatedUserAsync(cancellationToken);
        if (errorResult is not null)
        {
            return errorResult;
        }

        if (currentUser is not PoliceOfficer officer)
        {
            return Problem(
                title: "Forbidden",
                detail: "Only PoliceOfficer accounts can access station KPI metrics.",
                statusCode: StatusCodes.Status403Forbidden);
        }

        if (!string.IsNullOrWhiteSpace(stationName) &&
            !string.Equals(stationName.Trim(), officer.StationName, StringComparison.OrdinalIgnoreCase))
        {
            return Problem(
                title: "Forbidden",
                detail: "Police officers can only view KPI metrics for their own assigned station.",
                statusCode: StatusCodes.Status403Forbidden);
        }

        try
        {
            var kpi = await _historyService.GetStationKpisAsync(officer.StationName, cancellationToken);
            if (kpi is null)
            {
                return Problem(
                    title: "Station KPIs not found",
                    detail: $"No KPI data found for station '{officer.StationName}'.",
                    statusCode: StatusCodes.Status404NotFound);
            }

            return Ok(kpi);
        }
        catch (SqlException ex)
        {
            return DatabaseProblem(ex);
        }
    }

    /// <summary>
    /// Returns overall system-wide KPI metrics from <c>dbo.vw_StationKPIs</c>.
    /// Restricted to authenticated <c>PoliceOfficer</c> accounts.
    /// </summary>
    [HttpGet("kpis/overall")]
    [ProducesResponseType(typeof(StationKpiDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetOverallKpis(CancellationToken cancellationToken)
    {
        var (currentUser, errorResult) = await ResolveAuthenticatedUserAsync(cancellationToken);
        if (errorResult is not null)
        {
            return errorResult;
        }

        if (currentUser is not PoliceOfficer)
        {
            return Problem(
                title: "Forbidden",
                detail: "Only PoliceOfficer accounts can access overall KPI metrics.",
                statusCode: StatusCodes.Status403Forbidden);
        }

        try
        {
            var kpi = await _historyService.GetOverallKpisAsync(cancellationToken);
            if (kpi is null)
            {
                return Problem(
                    title: "Overall KPIs not found",
                    detail: "No aggregate KPI data is available.",
                    statusCode: StatusCodes.Status404NotFound);
            }

            return Ok(kpi);
        }
        catch (SqlException ex)
        {
            return DatabaseProblem(ex);
        }
    }

    private async Task<(User? User, IActionResult? ErrorResult)> ResolveAuthenticatedUserAsync(
        CancellationToken cancellationToken)
    {
        if (User.Identity?.IsAuthenticated != true)
        {
            return (null, Problem(
                title: "Unauthorized",
                detail: "A valid Clerk authentication session is required.",
                statusCode: StatusCodes.Status401Unauthorized));
        }

        var clerkUserId = User.FindFirst("sub")?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (string.IsNullOrWhiteSpace(clerkUserId))
        {
            return (null, Problem(
                title: "Unauthorized",
                detail: "Authenticated token is missing the Clerk user subject claim.",
                statusCode: StatusCodes.Status401Unauthorized));
        }

        try
        {
            var resolvedUser = await _accountService.ResolveOrProvisionCurrentUserAsync(
                clerkUserId,
                User,
                cancellationToken);
            if (resolvedUser is null)
            {
                return (null, Problem(
                    title: "Forbidden",
                    detail: "Authenticated Clerk account is not linked to an active user profile.",
                    statusCode: StatusCodes.Status403Forbidden));
            }

            return (resolvedUser, null);
        }
        catch (SqlException ex)
        {
            return (null, DatabaseProblem(ex));
        }
    }

    private ObjectResult DatabaseProblem(SqlException ex)
    {
        _logger.LogError(ex, "Database read error in HistoryController (SqlError {ErrorNumber}).", ex.Number);
        return Problem(
            title: "Database query failed",
            detail: "An error occurred while reading analytics or history records.",
            statusCode: StatusCodes.Status500InternalServerError);
    }
}
