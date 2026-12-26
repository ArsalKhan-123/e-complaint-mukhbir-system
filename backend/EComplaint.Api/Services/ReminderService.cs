using System.Data;
using EComplaint.Api.Models;
using EComplaint.Api.Repositories;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Services;

public sealed class ReminderService
{
    private readonly DatabaseConnectionFactory _dbFactory;

    public ReminderService(DatabaseConnectionFactory dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<bool> AddReminderAsync(
        ReminderItem reminder,
        CancellationToken cancellationToken = default)
    {
        if (reminder is null ||
            reminder.UserId <= 0 ||
            reminder.ScheduleId <= 0 ||
            reminder.NextReminderAt == DateTime.MinValue)
        {
            return false;
        }

        try
        {
            await using var connection = _dbFactory.CreateConnection();
            await connection.OpenAsync(cancellationToken);

            const string ownershipSql = """
                SELECT COUNT(*)
                FROM dbo.CaseSchedules AS s
                INNER JOIN dbo.PoliceOfficers AS p
                    ON s.AssignedOfficerId = p.OfficerId
                WHERE s.ScheduleId = @ScheduleId
                  AND p.UserId = @UserId
                  AND p.IsActive = 1
                  AND s.CaseStatus = N'Pending';
                """;

            await using (var checkCommand = new SqlCommand(ownershipSql, connection))
            {
                checkCommand.Parameters.Add("@ScheduleId", SqlDbType.Int).Value = reminder.ScheduleId;
                checkCommand.Parameters.Add("@UserId", SqlDbType.Int).Value = reminder.UserId;
                var validSchedule = Convert.ToInt32(await checkCommand.ExecuteScalarAsync(cancellationToken));
                if (validSchedule == 0)
                {
                    return false;
                }
            }

            await using var command = new SqlCommand("dbo.AddCaseReminder", connection)
            {
                CommandType = CommandType.StoredProcedure
            };
            command.Parameters.Add("@ScheduleId", SqlDbType.Int).Value = reminder.ScheduleId;
            command.Parameters.Add("@NextReminderAt", SqlDbType.DateTime2).Value = reminder.NextReminderAt.ToUniversalTime();
            await command.ExecuteNonQueryAsync(cancellationToken);
            return true;
        }
        catch (SqlException)
        {
            return false;
        }
    }

    public async Task<IReadOnlyList<ReminderItem>> GetAllRemindersAsync(
        int officerUserId,
        CancellationToken cancellationToken = default)
    {
        return await QueryRemindersAsync(officerUserId, activeOnly: false, cancellationToken);
    }

    public async Task<IReadOnlyList<ReminderItem>> GetActiveRemindersAsync(
        int officerUserId,
        CancellationToken cancellationToken = default)
    {
        return await QueryRemindersAsync(officerUserId, activeOnly: true, cancellationToken);
    }

    public async Task<IReadOnlyList<ReminderItem>> GetActiveRemindersForUserAsync(
        int targetUserId,
        CancellationToken cancellationToken = default)
    {
        if (targetUserId <= 0)
        {
            return Array.Empty<ReminderItem>();
        }

        return await QueryRemindersAsync(targetUserId, activeOnly: true, cancellationToken);
    }

    public async Task<bool> CompleteReminderAsync(
        int reminderId,
        int officerUserId,
        CancellationToken cancellationToken = default)
    {
        if (reminderId <= 0 || officerUserId <= 0)
        {
            return false;
        }

        try
        {
            await using var connection = _dbFactory.CreateConnection();
            await connection.OpenAsync(cancellationToken);

            const string ownershipSql = """
                SELECT COUNT(*)
                FROM dbo.CaseReminders AS r
                INNER JOIN dbo.CaseSchedules AS s
                    ON s.ScheduleId = r.ScheduleId
                INNER JOIN dbo.PoliceOfficers AS p
                    ON p.OfficerId = s.AssignedOfficerId
                WHERE r.ReminderId = @ReminderId
                  AND p.UserId = @UserId
                  AND r.Status = N'Active';
                """;

            await using (var checkCommand = new SqlCommand(ownershipSql, connection))
            {
                checkCommand.Parameters.Add("@ReminderId", SqlDbType.Int).Value = reminderId;
                checkCommand.Parameters.Add("@UserId", SqlDbType.Int).Value = officerUserId;
                if (Convert.ToInt32(await checkCommand.ExecuteScalarAsync(cancellationToken)) == 0)
                {
                    return false;
                }
            }

            await using var command = new SqlCommand("dbo.CompleteCaseReminder", connection)
            {
                CommandType = CommandType.StoredProcedure
            };
            command.Parameters.Add("@ReminderId", SqlDbType.Int).Value = reminderId;
            return await command.ExecuteNonQueryAsync(cancellationToken) > 0;
        }
        catch (SqlException)
        {
            return false;
        }
    }

    public async Task<IReadOnlyList<ReminderItem>> ProcessDueRemindersAsync(
        DateTime currentTime,
        int batchSize = 100,
        CancellationToken cancellationToken = default)
    {
        var dueReminders = new List<ReminderItem>();
        if (batchSize <= 0)
        {
            return dueReminders;
        }

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand("dbo.ProcessDueCaseReminders", connection)
        {
            CommandType = CommandType.StoredProcedure
        };
        command.Parameters.Add("@CurrentTime", SqlDbType.DateTime2).Value = currentTime.ToUniversalTime();
        command.Parameters.Add("@BatchSize", SqlDbType.Int).Value = batchSize;

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            dueReminders.Add(new ReminderItem
            {
                ReminderId = reader.GetInt32(reader.GetOrdinal("ReminderId")),
                ScheduleId = reader.GetInt32(reader.GetOrdinal("ScheduleId")),
                UserId = reader.GetInt32(reader.GetOrdinal("UserId")),
                NextReminderAt = reader.GetDateTime(reader.GetOrdinal("PreviousReminderAt")),
                ReminderIntervalHours = 24,
                Status = "Active"
            });
        }

        return dueReminders;
    }

    private async Task<IReadOnlyList<ReminderItem>> QueryRemindersAsync(
        int officerUserId,
        bool activeOnly,
        CancellationToken cancellationToken)
    {
        const string sql = """
            SELECT R.ReminderId, R.ScheduleId, R.NextReminderAt, R.Status, P.UserId
            FROM dbo.CaseReminders AS R
            INNER JOIN dbo.CaseSchedules AS S
                ON R.ScheduleId = S.ScheduleId
            INNER JOIN dbo.PoliceOfficers AS P
                ON S.AssignedOfficerId = P.OfficerId
            WHERE P.UserId = @UserId
              AND (@ActiveOnly = 0 OR R.Status = N'Active')
            ORDER BY R.ReminderId;
            """;

        var reminders = new List<ReminderItem>();

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@UserId", SqlDbType.Int).Value = officerUserId;
        command.Parameters.Add("@ActiveOnly", SqlDbType.Bit).Value = activeOnly;

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            reminders.Add(new ReminderItem
            {
                ReminderId = reader.GetInt32(reader.GetOrdinal("ReminderId")),
                ScheduleId = reader.GetInt32(reader.GetOrdinal("ScheduleId")),
                UserId = reader.GetInt32(reader.GetOrdinal("UserId")),
                NextReminderAt = reader.GetDateTime(reader.GetOrdinal("NextReminderAt")),
                ReminderIntervalHours = 24,
                Status = reader.GetString(reader.GetOrdinal("Status"))
            });
        }

        return reminders;
    }
}
