<<<<<<< HEAD
using EComplaint.Api.DTOs;

namespace EComplaint.Api.Models;

/// <summary>
/// Domain entity representing an area-scoped Mukhbir informant.
/// Demonstrates <b>Inheritance</b> from <see cref="User"/> and <b>Polymorphism</b> by overriding <see cref="GetDashboardSections"/>.
/// </summary>
public sealed class Mukhbir : User
{
    public Mukhbir(
        int userId,
        string clerkUserId,
        string fullName,
        string? cnic,
        string? phone,
        string email,
        bool isActive,
        DateTime createdAt,
        int? areaId)
        : base(userId, clerkUserId, fullName, cnic, phone, email, "Mukhbir", isActive, createdAt)
    {
        AreaId = areaId;
    }

    public int? AreaId { get; }

    /// <inheritdoc />
    public override IReadOnlyList<DashboardSectionDto> GetDashboardSections() =>
    [
        new DashboardSectionDto(
            Key: "pending-verifications",
            Title: "Pending Area Verifications",
            Description: "View complaints in your assigned area awaiting Mukhbir verification.",
            Route: "/dashboard?section=pending-verifications"),
        new DashboardSectionDto(
            Key: "verification-log",
            Title: "My Verification Log",
            Description: "Audit your past Verified, Rejected, and Flagged verification decisions and remarks.",
            Route: "/dashboard?section=verification-log"),
        new DashboardSectionDto(
            Key: "area-statistics",
            Title: "Area Statistics",
            Description: "Monitor complaint volume and crime category breakdowns for your area.",
            Route: "/dashboard?section=area-statistics"),
        new DashboardSectionDto(
            Key: "response-history",
            Title: "Response History",
            Description: "Review historical notification response turnaround and outcomes.",
            Route: "/dashboard?section=response-history")
    ];
}
=======
namespace EComplaint.Api.Models;

public class Mukhbir : User
{
    public Mukhbir()
    {
        Role = "Mukhbir";
    }

    public override List<string> GetDashboardSections()
    {
        return new List<string>
        {
            "Pending Area Complaints",
            "Verify / Flag Incident",
            "Verification Audit History"
        };
    }
}
>>>>>>> origin/main
