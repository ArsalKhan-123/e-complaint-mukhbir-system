
namespace EComplaintBackend.Models
{
    public class ReminderItem
    {
        public int ReminderId { get; set; }

        public int ScheduleId { get; set; }

        public DateTime NextReminderAt { get; set; }

        public int ReminderIntervalHours { get; set; }

        public string Status { get; set; }

        public ReminderItem()
        {
            ReminderIntervalHours = 24;
            Status = "Active";
        }

        public ReminderItem(int reminderId, int scheduleId,
                            DateTime nextReminderAt)
        {
            ReminderId = reminderId;
            ScheduleId = scheduleId;
            NextReminderAt = nextReminderAt;
            ReminderIntervalHours = 24;
            Status = "Active";
        }
    }
}
