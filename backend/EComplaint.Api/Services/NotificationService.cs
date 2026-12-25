
using System.Collections.Generic;
using EComplaintBackend.Models;

namespace EComplaintBackend.Services
{
    public class NotificationService
    {
        private readonly List<AppNotification> notifications =
            new List<AppNotification>();

        private int nextNotificationId = 1;

        public void AddNotification(int reminderId, string message)
        {
            if (reminderId <= 0 ||
                string.IsNullOrWhiteSpace(message))
            {
                return;
            }

            AppNotification notification =
                new AppNotification(reminderId, message);

            notification.NotificationId = nextNotificationId++;

            notifications.Add(notification);
        }

        public List<AppNotification> GetAllNotifications()
        {
            return new List<AppNotification>(notifications);
        }

        public List<AppNotification> GetUnreadNotifications()
        {
            return notifications.FindAll(
                notification => !notification.IsRead);
        }

        public bool MarkAsRead(int notificationId)
        {
            AppNotification? notification = notifications.Find(
                item => item.NotificationId == notificationId);

            if (notification == null)
                return false;

            notification.IsRead = true;

            return true;
        }

        public bool DeleteNotification(int notificationId)
        {
            AppNotification? notification = notifications.Find(
                item => item.NotificationId == notificationId);

            if (notification == null)
                return false;

            notifications.Remove(notification);

            return true;
        }
    }
}
