
using System;
using System.Collections.Generic;
using EComplaintBackend.Models;

namespace EComplaintBackend.Services
{
    public class ReminderService
    {
        private List<ReminderItem> reminders = new List<ReminderItem>();

        private readonly CaseScheduleService _scheduleService;

        public ReminderService(CaseScheduleService scheduleService)
        {
            _scheduleService = scheduleService;
        }

        public bool AddReminder(ReminderItem reminder)
        {
            if (reminder == null ||
                reminder.ReminderIntervalHours <= 0 ||
                _scheduleService.IsScheduleOrCaseCompleted(reminder.ScheduleId))
            {
                return false;
            }

            foreach (ReminderItem item in reminders)
            {
                if (item.ReminderId == reminder.ReminderId)
                {
                    return false;
                }
            }

            reminders.Add(reminder);
            return true;
        }

        public List<ReminderItem> GetAllReminders()
        {
            return new List<ReminderItem>(reminders);
        }

        public bool CompleteReminder(int reminderId)
        {
            foreach (ReminderItem item in reminders)
            {
                if (item.ReminderId == reminderId)
                {
                    item.Status = "Completed";
                    return true;
                }
            }

            return false;
        }

        public void StopCompletedCaseReminders()
        {
            foreach (ReminderItem item in reminders)
            {
                if (item.Status == "Active" &&
                    _scheduleService.IsScheduleOrCaseCompleted(item.ScheduleId))
                {
                    item.Status = "Completed";
                }
            }
        }

        public List<ReminderItem> ProcessDueReminders(DateTime currentTime)
        {
            StopCompletedCaseReminders();

            List<ReminderItem> dueReminders = new List<ReminderItem>();

            foreach (ReminderItem item in reminders)
            {
                if (item.Status == "Active" &&
                    item.NextReminderAt <= currentTime)
                {
                    dueReminders.Add(item);

                    while (item.NextReminderAt <= currentTime)
                    {
                        item.NextReminderAt =
                            item.NextReminderAt.AddHours(
                                item.ReminderIntervalHours);
                    }
                }
            }

            return dueReminders;
        }
    }
}
