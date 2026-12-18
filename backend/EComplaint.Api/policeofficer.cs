namespace Project.Models;

public class PoliceOfficer : User
{
    public int OfficerId { get; set; }
    public string BadgeNumber { get; set; } = string.Empty;
    public string StationName { get; set; } = string.Empty;
    public string Rank { get; set; } = string.Empty;
    public bool IsAvailable { get; set; } = true;

    public PoliceOfficer()
    {
        Role = "PoliceOfficer";
    }

    public bool CanHandleStation(string? targetStation)
    {
        return !string.IsNullOrWhiteSpace(StationName) &&
               !string.IsNullOrWhiteSpace(targetStation) &&
               string.Equals(StationName.Trim(), targetStation.Trim(), StringComparison.OrdinalIgnoreCase);
    }

    public override List<string> GetDashboardSections()
    {
        return new List<string>
        {
            "Station FIR Queue",
            "Assigned Cases",
            "Inquiry Schedules",
            "Active Schedule Reminders"
        };
    }
}