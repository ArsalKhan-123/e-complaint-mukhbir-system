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