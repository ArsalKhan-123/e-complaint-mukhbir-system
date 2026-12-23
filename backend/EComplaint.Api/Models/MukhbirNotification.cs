namespace EComplaint.Api.Models;

public class MukhbirNotification
{
    public int NotificationId { get; set; }
    public int ComplaintId { get; set; }
    public int MukhbirUserId { get; set; }
    public string ResponseStatus { get; set; } = string.Empty;
    public string? Remarks { get; set; }
    public DateTime? RespondedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public string? Landmark { get; set; }
    public string? ChatSummary { get; set; }
    public DateTime? IncidentDateTime { get; set; }
    public string? AreaName { get; set; }
    public string? FirNumber { get; set; }
}