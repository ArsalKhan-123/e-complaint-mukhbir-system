namespace EComplaint.Api.Models;

public class CaseSchedule
{
    public int ScheduleId { get; set; }
    public int FirId { get; set; }
    public int AssignedOfficerId { get; set; }
    public DateTime ScheduleDateTime { get; set; }
    public string Type { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
