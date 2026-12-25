
using System;

namespace EComplaintBackend.Models
{
    public class AppNotification
    {
        public int NotificationId { get; set; }

        public int ReminderId { get; set; }

        public string Message { get; set; }

        public DateTime CreatedAt { get; set; }

        public bool IsRead { get; set; }

        public AppNotification()
        {
            Message = string.Empty;
            CreatedAt = DateTime.Now;
            IsRead = false;
        }

        public AppNotification(int reminderId, string message)
        {
            ReminderId = reminderId;
            Message = message;
            CreatedAt = DateTime.Now;
            IsRead = false;
        }
    }
}
