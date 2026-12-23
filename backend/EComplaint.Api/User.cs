namespace Project.Models;

public abstract class User
{
    public int UserId { get; set; }
    public string? ClerkUserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string CNIC { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Role { get; set; } = "PoliceOfficer";

    public abstract List<string> GetDashboardSections();
}