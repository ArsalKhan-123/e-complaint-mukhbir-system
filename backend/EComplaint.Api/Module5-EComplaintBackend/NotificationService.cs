using System.Collections.Generic;
using EComplaintBackend.Models;

namespace EComplaintBackend.Services
{
    public class NotificationService
    {
        private List<AppNotification> notifications =
            new List<AppNotification>();

        private int nextNotificationId = 1;

        public void AddNotification(int reminderId, string message)
        {
            AppNotification notification = new AppNotification(
                nextNotificationId,
                reminderId,
                message
            );

            notifications.Add(notification);
            nextNotificationId++;
        }

        public List<AppNotification> GetAllNotifications()
        {
            return new List<AppNotification>(notifications);
        }

        public List<AppNotification> GetUnreadNotifications()
        {
            return notifications.FindAll(n => !n.IsRead);
        }

        public bool MarkAsRead(int notificationId)
        {
            foreach (AppNotification item in notifications)
            {
                if (item.NotificationId == notificationId)
                {
                    item.IsRead = true;
                    return true;
                }
            }

            return false;
        }
    }
}