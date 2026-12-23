namespace EComplaint.Api.DTOs;

/// <summary>
/// Read-only summary metric card rendered on role-based dashboards.
/// </summary>
public sealed record DashboardSummaryCardDto(
    string Key,
    string Label,
    string Value,
    string? Unit = null,
    string? Subtitle = null);
