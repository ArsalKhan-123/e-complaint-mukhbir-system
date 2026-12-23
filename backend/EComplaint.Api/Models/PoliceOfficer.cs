using EComplaint.Api.DTOs;

namespace EComplaint.Api.Models;

/// <summary>
/// Domain entity representing a Police Officer linked to <c>dbo.PoliceOfficers</c>.
/// Demonstrates <b>Inheritance</b> from <see cref="User"/> and <b>Polymorphism</b> by overriding <see cref="GetDashboardSections"/>.
/// </summary>
public sealed class PoliceOfficer : User
{
    public PoliceOfficer(
        int userId,
        string clerkUserId,
        string fullName,
        string? cnic,
        string? phone,
        string email,
        bool isActive,
        DateTime createdAt,
        int officerId,
        string badgeNumber,
        string rank,
        string stationName,
        int? areaId = null)
        : base(userId, clerkUserId, fullName, cnic, phone, email, "PoliceOfficer", isActive, createdAt)
    {
        OfficerId = officerId;
        BadgeNumber = badgeNumber;
        Rank = rank;
        StationName = stationName;
        AreaId = areaId;
    }

    public int OfficerId { get; }
    public string BadgeNumber { get; }
    public string Rank { get; }
    public string StationName { get; }
    public int? AreaId { get; }

    /// <inheritdoc />
    public override IReadOnlyList<DashboardSectionDto> GetDashboardSections() =>
    [
        new DashboardSectionDto(
            Key: "assigned-cases",
            Title: "Assigned Cases",
            Description: "Review FIRs and case schedules assigned to you and your station.",
            Route: "/dashboard?section=assigned-cases"),
        new DashboardSectionDto(
            Key: "inquiry-schedule",
            Title: "Inquiry Schedule",
            Description: "Track upcoming and completed inquiry dates and reminder counts.",
            Route: "/dashboard?section=inquiry-schedule"),
        new DashboardSectionDto(
            Key: "case-status-overview",
            Title: "Case Status Overview",
            Description: "Inspect Pending vs Completed case distributions across station schedules.",
            Route: "/dashboard?section=case-status-overview"),
        new DashboardSectionDto(
            Key: "station-kpis",
            Title: "Station KPIs",
            Description: "Analyze FIR conversion rate, false report rejections, and Mukhbir response metrics.",
            Route: "/dashboard?section=station-kpis")
    ];
}
