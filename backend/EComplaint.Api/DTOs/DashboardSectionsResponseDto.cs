namespace EComplaint.Api.DTOs;

/// <summary>
/// Outcome status for an authorization-checked timeline lookup.
/// </summary>
public enum TimelineLookupStatus
{
    Found,
    NotFound,
    Forbidden
}

/// <summary>
/// Result wrapper for <c>GetComplaintTimelineAsync</c> distinguishing NotFound from Forbidden.
/// </summary>
public sealed record ComplaintTimelineResult(
    TimelineLookupStatus Status,
    ComplaintTimelineDto? Timeline = null);

/// <summary>
/// Polymorphic dashboard configuration payload returned for the authenticated user.
/// </summary>
public sealed record DashboardSectionsResponseDto(
    int UserId,
    string FullName,
    string Role,
    int? AreaId,
    string? StationName,
    string? BadgeNumber,
    IReadOnlyList<DashboardSectionDto> Sections);
