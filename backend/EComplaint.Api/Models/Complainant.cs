using EComplaint.Api.DTOs;

namespace EComplaint.Api.Models;

/// <summary>
/// Domain entity representing a citizen Complainant.
/// Demonstrates <b>Inheritance</b> from <see cref="User"/> and <b>Polymorphism</b> by overriding <see cref="GetDashboardSections"/>.
/// </summary>
public sealed class Complainant : User
{
    public Complainant(
        int userId,
        string clerkUserId,
        string fullName,
        string? cnic,
        string? phone,
        string email,
        bool isActive,
        DateTime createdAt,
        int? areaId = null)
        : base(userId, clerkUserId, fullName, cnic, phone, email, "Complainant", isActive, createdAt)
    {
        AreaId = areaId;
    }

    public int? AreaId { get; }

    /// <inheritdoc />
    public override IReadOnlyList<DashboardSectionDto> GetDashboardSections() =>
    [
        new DashboardSectionDto(
            Key: "my-complaints",
            Title: "My Complaints",
            Description: "Review all submitted complaints and their current verification state.",
            Route: "/dashboard?section=my-complaints"),
        new DashboardSectionDto(
            Key: "complaint-timeline",
            Title: "Complaint Status & Timeline",
            Description: "Follow chronological case events from intake through verification and FIR registration.",
            Route: "/dashboard?section=complaint-timeline"),
        new DashboardSectionDto(
            Key: "my-firs",
            Title: "My FIRs",
            Description: "Access registered FIR numbers and station instructions for verified complaints.",
            Route: "/dashboard?section=my-firs"),
        new DashboardSectionDto(
            Key: "evidence",
            Title: "Evidence",
            Description: "Inspect evidence file paths attached to your submitted complaints.",
            Route: "/dashboard?section=evidence"),
        new DashboardSectionDto(
            Key: "upcoming-schedules",
            Title: "Upcoming Inquiry Dates & Reminders",
            Description: "Track scheduled officer inquiry dates and active follow-up reminders.",
            Route: "/dashboard?section=upcoming-schedules")
    ];
}
