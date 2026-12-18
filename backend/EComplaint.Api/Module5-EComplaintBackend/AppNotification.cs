namespace EComplaintBackend.Models
{
    public class AppNotification
    {
        public int NotificationId { get; set; }

        public int ReminderId { get; set; }

       public string Message { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; }

        public bool IsRead { get; set; }

        public AppNotification()
        {
            CreatedAt = DateTime.Now;
            IsRead = false;
        }

        public AppNotification(int notificationId, int reminderId,
                               string message)
        {
            NotificationId = notificationId;
            ReminderId = reminderId;
            Message = message;
            CreatedAt = DateTime.Now;
            IsRead = false;
        }
    }
}