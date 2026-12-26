using EComplaint.Api.Services;

namespace EComplaint.Api.Services;

public sealed class ReminderBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ReminderBackgroundService> _logger;

    public ReminderBackgroundService(
        IServiceScopeFactory scopeFactory,
        ILogger<ReminderBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Reminder background service started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var reminderService = scope.ServiceProvider.GetRequiredService<ReminderService>();
                var notificationService = scope.ServiceProvider.GetRequiredService<NotificationService>();

                var dueReminders = await reminderService.ProcessDueRemindersAsync(
                    DateTime.UtcNow,
                    batchSize: 100,
                    cancellationToken: stoppingToken);

                foreach (var reminder in dueReminders)
                {
                    var message =
                        $"Reminder: schedule #{reminder.ScheduleId} (reminder #{reminder.ReminderId}) is due for follow-up.";

                    await notificationService.AddNotificationAsync(
                        reminder.UserId,
                        reminder.ReminderId,
                        message,
                        stoppingToken);

                    _logger.LogInformation(
                        "Processed reminder {ReminderId} for schedule {ScheduleId} and notified user {UserId}.",
                        reminder.ReminderId,
                        reminder.ScheduleId,
                        reminder.UserId);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error while processing due case reminders.");
            }

            try
            {
                await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
        }

        _logger.LogInformation("Reminder background service stopped.");
    }
}
