namespace EComplaint.Api.Models;

public class ReminderItem
{
    public int ReminderId { get; set; }
    public int UserId { get; set; }
    public int ScheduleId { get; set; }
    public DateTime NextReminderAt { get; set; }
    public int ReminderIntervalHours { get; set; } = 24;
    public string Status { get; set; } = "Active";
}
