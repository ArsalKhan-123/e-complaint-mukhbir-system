
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace EComplaintBackend.Services
{
    public class ReminderBackgroundService : BackgroundService
    {
        private readonly ReminderService _reminderService;
        private readonly NotificationService _notificationService;
        private readonly ILogger<ReminderBackgroundService> _logger;

        public ReminderBackgroundService(
            ReminderService reminderService,
            NotificationService notificationService,
            ILogger<ReminderBackgroundService> logger)
        {
            _reminderService = reminderService;
            _notificationService = notificationService;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(
            CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                var dueReminders =
                    _reminderService.ProcessDueReminders(DateTime.Now);

                foreach (var reminder in dueReminders)
                {
                    string message =
                        $"Reminder is due for Schedule ID: {reminder.ScheduleId}";

                    _notificationService.AddNotification(
                        reminder.ReminderId,
                        message
                    );

                    _logger.LogInformation(message);
                }

                await Task.Delay(
                    TimeSpan.FromMinutes(1), stoppingToken);
            }
        }
    }
}
