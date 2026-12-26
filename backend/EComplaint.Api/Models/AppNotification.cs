namespace EComplaint.Api.Models;

public class AppNotification
{
    public int NotificationId { get; set; }
    public int UserId { get; set; }
    public int? ReminderId { get; set; }
    public string Message { get; set; } = string.Empty;
    public bool IsRead { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
