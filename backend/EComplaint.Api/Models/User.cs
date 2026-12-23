<<<<<<< HEAD
using EComplaint.Api.DTOs;

namespace EComplaint.Api.Models;

/// <summary>
/// Abstract base domain entity representing an authenticated system user synced from Clerk to <c>dbo.Users</c>.
/// Demonstrates <b>Abstraction</b> (abstract base type and abstract <see cref="GetDashboardSections"/> contract),
/// <b>Encapsulation</b> (read-only/protected state initialization), and <b>Polymorphism</b> (runtime dispatch per role).
/// </summary>
public abstract class User
{
    protected User(
        int userId,
        string clerkUserId,
        string fullName,
        string? cnic,
        string? phone,
        string email,
        string role,
        bool isActive,
        DateTime createdAt)
    {
        UserId = userId;
        ClerkUserId = clerkUserId;
        FullName = fullName;
        CNIC = cnic;
        Phone = phone;
        Email = email;
        Role = role;
        IsActive = isActive;
        CreatedAt = createdAt;
    }

    public int UserId { get; }
    public string ClerkUserId { get; }
    public string FullName { get; }
    public string? CNIC { get; }
    public string? Phone { get; }
    public string Email { get; }
    public string Role { get; }
    public bool IsActive { get; }
    public DateTime CreatedAt { get; }

    /// <summary>
    /// Returns the dashboard sections accessible to this user's concrete role.
    /// Demonstrates <b>Polymorphism</b>: callers invoke this on a <see cref="User"/> reference
    /// and receive role-specific sections at runtime without conditional branching.
    /// </summary>
    public abstract IReadOnlyList<DashboardSectionDto> GetDashboardSections();
}
=======
namespace EComplaint.Api.Models;

public abstract class User
{
    public int UserId { get; set; }
    public string ClerkUserId { get; set; } = string.Empty;
    public int? AreaId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? CNIC { get; set; }
    public string? Phone { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }

    public abstract List<string> GetDashboardSections();
}
>>>>>>> origin/main
