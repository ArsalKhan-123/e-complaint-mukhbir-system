namespace EComplaint.Api.DTOs;

/// <summary>
/// Immutable descriptor for a role-specific dashboard section returned polymorphically by <see cref="Models.User.GetDashboardSections"/>.
/// Demonstrates <b>Encapsulation</b> via init-only read-only record properties.
/// </summary>
public sealed record DashboardSectionDto(
    string Key,
    string Title,
    string Description,
    string Route);
