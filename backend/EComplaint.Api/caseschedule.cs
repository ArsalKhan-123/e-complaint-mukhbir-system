namespace Project.Models;

public class CaseSchedule
{
    public int ScheduleId { get; set; }
    public int FirId { get; set; }
    public int AssignedOfficerId { get; set; }
    public DateTime ScheduledDateTime { get; set; }
    public string Purpose { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public void Reschedule(DateTime newDateTime, string? newPurpose = null)
    {
        if (string.Equals(Status, "Completed", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Completed schedule ko reschedule nahi kiya ja sakta.");

        ScheduledDateTime = newDateTime;
        if (!string.IsNullOrWhiteSpace(newPurpose))
            Purpose = newPurpose.Trim();
    }

    public void MarkCompleted()
    {
        Status = "Completed";
    }
}