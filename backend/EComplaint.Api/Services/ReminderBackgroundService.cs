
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
            _logger.LogInformation(
                "Reminder Background Service started.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    List<Models.ReminderItem> dueReminders =
                        _reminderService.ProcessDueReminders(
                            DateTime.UtcNow);

                    foreach (var reminder in dueReminders)
                    {
                        string message =
                            $"Your case schedule reminder is due. Schedule ID: {reminder.ScheduleId}.";

                        _notificationService.AddNotification(
                            reminder.ReminderId,
                            message);

                        _logger.LogInformation(
                            "Reminder {ReminderId} processed for Schedule {ScheduleId}.",
                            reminder.ReminderId,
                            reminder.ScheduleId);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Error occurred while processing reminders.");
                }

                try
                {
                    await Task.Delay(
                        TimeSpan.FromMinutes(1),
                        stoppingToken);
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
            }

            _logger.LogInformation(
                "Reminder Background Service stopped.");
        }
    }
}
