using System.Data;
using EComplaint.Api.Models;
using EComplaint.Api.Repositories;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Services;

public sealed class CaseScheduleService
{
    private readonly DatabaseConnectionFactory _dbFactory;

    public CaseScheduleService(DatabaseConnectionFactory dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<IReadOnlyList<CaseSchedule>> GetSchedulesForOfficerAsync(
        int officerUserId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT s.ScheduleId, s.FirId, s.AssignedOfficerId, s.ScheduledDateTime,
                   s.Type, s.CaseStatus, s.CreatedAt
            FROM dbo.CaseSchedules AS s
            INNER JOIN dbo.PoliceOfficers AS p
                ON p.OfficerId = s.AssignedOfficerId
            WHERE p.UserId = @OfficerUserId
            ORDER BY s.ScheduleId;
            """;

        var schedules = new List<CaseSchedule>();

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@OfficerUserId", SqlDbType.Int).Value = officerUserId;

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            schedules.Add(new CaseSchedule
            {
                ScheduleId = reader.GetInt32(reader.GetOrdinal("ScheduleId")),
                FirId = reader.GetInt32(reader.GetOrdinal("FirId")),
                AssignedOfficerId = reader.GetInt32(reader.GetOrdinal("AssignedOfficerId")),
                ScheduleDateTime = reader.GetDateTime(reader.GetOrdinal("ScheduledDateTime")),
                Type = reader.GetString(reader.GetOrdinal("Type")),
                Status = reader.GetString(reader.GetOrdinal("CaseStatus")),
                CreatedAt = reader.GetDateTime(reader.GetOrdinal("CreatedAt"))
            });
        }

        return schedules;
    }

    public async Task<bool> AddScheduleForOfficerAsync(
        int officerUserId,
        int firId,
        DateTime scheduleDateTime,
        string type,
        CancellationToken cancellationToken = default)
    {
        if (officerUserId <= 0 || firId <= 0 || scheduleDateTime == DateTime.MinValue ||
            string.IsNullOrWhiteSpace(type))
        {
            return false;
        }

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        const string officerSql = """
            SELECT p.OfficerId, p.AreaId
            FROM dbo.PoliceOfficers AS p
            WHERE p.UserId = @UserId AND p.IsActive = 1;
            """;

        int officerId;
        int? officerAreaId;

        await using (var officerCmd = new SqlCommand(officerSql, connection))
        {
            officerCmd.Parameters.Add("@UserId", SqlDbType.Int).Value = officerUserId;
            await using var reader = await officerCmd.ExecuteReaderAsync(cancellationToken);
            if (!await reader.ReadAsync(cancellationToken))
            {
                return false;
            }

            officerId = reader.GetInt32(0);
            officerAreaId = reader.IsDBNull(1) ? null : reader.GetInt32(1);
        }

        const string firSql = """
            SELECT c.AreaId
            FROM dbo.FIRS AS f
            INNER JOIN dbo.Complaints AS c ON c.ComplaintId = f.ComplaintId
            WHERE f.FirId = @FirId;
            """;

        await using (var firCmd = new SqlCommand(firSql, connection))
        {
            firCmd.Parameters.Add("@FirId", SqlDbType.Int).Value = firId;
            var areaValue = await firCmd.ExecuteScalarAsync(cancellationToken);
            if (areaValue is null || areaValue == DBNull.Value)
            {
                return false;
            }

            var complaintAreaId = Convert.ToInt32(areaValue);
            if (officerAreaId.HasValue && officerAreaId.Value != complaintAreaId)
            {
                return false;
            }
        }

        const string insertSql = """
            INSERT INTO dbo.CaseSchedules (FirId, AssignedOfficerId, ScheduledDateTime, Type)
            OUTPUT INSERTED.ScheduleId
            VALUES (@FirId, @AssignedOfficerId, @ScheduledDateTime, @Type);
            """;

        await using var insertCmd = new SqlCommand(insertSql, connection);
        insertCmd.Parameters.Add("@FirId", SqlDbType.Int).Value = firId;
        insertCmd.Parameters.Add("@AssignedOfficerId", SqlDbType.Int).Value = officerId;
        insertCmd.Parameters.Add("@ScheduledDateTime", SqlDbType.DateTime2).Value =
            scheduleDateTime.Kind == DateTimeKind.Unspecified
                ? scheduleDateTime
                : scheduleDateTime.ToUniversalTime();
        insertCmd.Parameters.Add("@Type", SqlDbType.NVarChar, 80).Value = type.Trim();

        var result = await insertCmd.ExecuteScalarAsync(cancellationToken);
        return result is not null && result != DBNull.Value;
    }

    public async Task<bool> MarkScheduleCompletedAsync(
        int scheduleId,
        int officerUserId,
        CancellationToken cancellationToken = default)
    {
        if (scheduleId <= 0 || officerUserId <= 0)
        {
            return false;
        }

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        await using var tx = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);

        try
        {
            const string scheduleSql = """
                UPDATE dbo.CaseSchedules
                SET CaseStatus = N'Completed'
                WHERE ScheduleId = @ScheduleId
                  AND CaseStatus = N'Pending'
                  AND AssignedOfficerId IN (
                      SELECT OfficerId FROM dbo.PoliceOfficers
                      WHERE UserId = @OfficerUserId AND IsActive = 1
                  );
                """;

            await using (var scheduleCmd = new SqlCommand(scheduleSql, connection, tx))
            {
                scheduleCmd.Parameters.Add("@ScheduleId", SqlDbType.Int).Value = scheduleId;
                scheduleCmd.Parameters.Add("@OfficerUserId", SqlDbType.Int).Value = officerUserId;
                if (await scheduleCmd.ExecuteNonQueryAsync(cancellationToken) == 0)
                {
                    await tx.RollbackAsync(cancellationToken);
                    return false;
                }
            }

            const string reminderSql = """
                UPDATE dbo.CaseReminders
                SET Status = N'Completed'
                WHERE ScheduleId = @ScheduleId AND Status = N'Active';
                """;

            await using (var reminderCmd = new SqlCommand(reminderSql, connection, tx))
            {
                reminderCmd.Parameters.Add("@ScheduleId", SqlDbType.Int).Value = scheduleId;
                await reminderCmd.ExecuteNonQueryAsync(cancellationToken);
            }

            await tx.CommitAsync(cancellationToken);
            return true;
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }
    }

    public async Task<bool> MarkCaseCompletedAsync(
        int firId,
        int officerUserId,
        CancellationToken cancellationToken = default)
    {
        if (firId <= 0 || officerUserId <= 0)
        {
            return false;
        }

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        await using var tx = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);

        try
        {
            const string scheduleSql = """
                UPDATE dbo.CaseSchedules
                SET CaseStatus = N'Completed'
                WHERE FirId = @FirId
                  AND CaseStatus = N'Pending'
                  AND AssignedOfficerId IN (
                      SELECT OfficerId FROM dbo.PoliceOfficers
                      WHERE UserId = @OfficerUserId AND IsActive = 1
                  );
                """;

            await using (var scheduleCmd = new SqlCommand(scheduleSql, connection, tx))
            {
                scheduleCmd.Parameters.Add("@FirId", SqlDbType.Int).Value = firId;
                scheduleCmd.Parameters.Add("@OfficerUserId", SqlDbType.Int).Value = officerUserId;
                if (await scheduleCmd.ExecuteNonQueryAsync(cancellationToken) == 0)
                {
                    await tx.RollbackAsync(cancellationToken);
                    return false;
                }
            }

            const string reminderSql = """
                UPDATE r
                SET r.Status = N'Completed'
                FROM dbo.CaseReminders AS r
                INNER JOIN dbo.CaseSchedules AS s ON s.ScheduleId = r.ScheduleId
                WHERE s.FirId = @FirId
                  AND s.AssignedOfficerId IN (
                      SELECT OfficerId FROM dbo.PoliceOfficers
                      WHERE UserId = @OfficerUserId AND IsActive = 1
                  )
                  AND r.Status = N'Active';
                """;

            await using (var reminderCmd = new SqlCommand(reminderSql, connection, tx))
            {
                reminderCmd.Parameters.Add("@FirId", SqlDbType.Int).Value = firId;
                reminderCmd.Parameters.Add("@OfficerUserId", SqlDbType.Int).Value = officerUserId;
                await reminderCmd.ExecuteNonQueryAsync(cancellationToken);
            }

            await tx.CommitAsync(cancellationToken);
            return true;
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }
    }
}
