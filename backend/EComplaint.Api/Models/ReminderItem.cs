
using System;

namespace EComplaintBackend.Models
{
    public class ReminderItem
    {
        public int ReminderId { get; set; }

        public int UserId { get; set; }

        public int ScheduleId { get; set; }

        public DateTime NextReminderAt { get; set; }

        public int ReminderIntervalHours { get; set; } = 24;

        public string Status { get; set; } = "Active";

        public ReminderItem()
        {
        }

        public ReminderItem(
            int reminderId,
            int scheduleId,
            DateTime nextReminderAt)
        {
            ReminderId = reminderId;
            ScheduleId = scheduleId;
            NextReminderAt = nextReminderAt;
            ReminderIntervalHours = 24;
            Status = "Active";
        }

        public ReminderItem(
            int reminderId,
            int userId,
            int scheduleId,
            DateTime nextReminderAt,
            int reminderIntervalHours)
        {
            ReminderId = reminderId;
            UserId = userId;
            ScheduleId = scheduleId;
            NextReminderAt = nextReminderAt;
            ReminderIntervalHours = reminderIntervalHours;
            Status = "Active";
        }
    }
}
