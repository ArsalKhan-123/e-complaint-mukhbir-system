using System.Data;
using EComplaint.Api.DTOs;
using EComplaint.Api.Repositories;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Services;

public sealed class ComplaintService
{
    private readonly DatabaseConnectionFactory _dbFactory;

    public ComplaintService(DatabaseConnectionFactory dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<ComplaintCreatedDto> CreateComplaintAsync(
        int complainantUserId,
        CreateComplaintRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.AreaId <= 0)
        {
            throw new ArgumentException("Please select a valid area.");
        }

        if (request.CategoryId <= 0)
        {
            throw new ArgumentException("Please select a valid crime category.");
        }

        if (request.IncidentDateTime == DateTime.MinValue)
        {
            throw new ArgumentException("Incident date and time is required.");
        }

        var incidentDateTime = request.IncidentDateTime.Kind == DateTimeKind.Unspecified
            ? request.IncidentDateTime
            : request.IncidentDateTime.ToUniversalTime();

        if (incidentDateTime > DateTime.UtcNow.AddMinutes(5))
        {
            throw new ArgumentException("Incident date and time cannot be in the future.");
        }

        var landmark = string.IsNullOrWhiteSpace(request.Landmark) ? null : request.Landmark.Trim();
        var chatSummary = string.IsNullOrWhiteSpace(request.ChatSummary) ? null : request.ChatSummary.Trim();

        if (landmark is { Length: > 255 })
        {
            throw new ArgumentException("Landmark must be 255 characters or fewer.");
        }

        if (chatSummary is not null && chatSummary.Length < 10)
        {
            throw new ArgumentException("Complaint summary must contain at least 10 characters.");
        }

        if (chatSummary is { Length: > 8000 })
        {
            throw new ArgumentException("Complaint summary is too long.");
        }

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        await using var tx = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);

        try
        {
            const string lookupSql = """
                SELECT a.AreaName, a.StationName,
                       (SELECT CategoryName FROM dbo.CrimeCategories WHERE CategoryId = @CategoryId) AS CategoryName,
                       (SELECT COUNT(*) FROM dbo.CrimeCategories WHERE CategoryId = @CategoryId) AS CategoryCount
                FROM dbo.Areas AS a
                WHERE a.AreaId = @AreaId;
                """;

            string areaName;
            string stationName;
            string categoryName;

            await using (var lookupCmd = new SqlCommand(lookupSql, connection, tx))
            {
                lookupCmd.Parameters.Add("@AreaId", SqlDbType.Int).Value = request.AreaId;
                lookupCmd.Parameters.Add("@CategoryId", SqlDbType.Int).Value = request.CategoryId;
                await using var reader = await lookupCmd.ExecuteReaderAsync(cancellationToken);
                if (!await reader.ReadAsync(cancellationToken))
                {
                    await reader.CloseAsync();
                    await tx.RollbackAsync(cancellationToken);
                    throw new ArgumentException("The selected area does not exist.");
                }

                if (reader.GetInt32(3) == 0)
                {
                    await reader.CloseAsync();
                    await tx.RollbackAsync(cancellationToken);
                    throw new ArgumentException("The selected crime category does not exist.");
                }

                areaName = reader.GetString(0);
                stationName = reader.GetString(1);
                categoryName = reader.GetString(2);
            }

            const string insertComplaintSql = """
                INSERT INTO dbo.Complaints
                    (ComplainantId, AreaId, CatId, IncidentDateTime, Landmark, ChatSummary, Status)
                OUTPUT INSERTED.ComplaintId, INSERTED.CreatedAt
                VALUES
                    (@ComplainantId, @AreaId, @CategoryId, @IncidentDateTime, @Landmark, @ChatSummary, N'Pending');
                """;

            int complaintId;
            DateTime createdAt;
            await using (var insertCmd = new SqlCommand(insertComplaintSql, connection, tx))
            {
                insertCmd.Parameters.Add("@ComplainantId", SqlDbType.Int).Value = complainantUserId;
                insertCmd.Parameters.Add("@AreaId", SqlDbType.Int).Value = request.AreaId;
                insertCmd.Parameters.Add("@CategoryId", SqlDbType.Int).Value = request.CategoryId;
                insertCmd.Parameters.Add("@IncidentDateTime", SqlDbType.DateTime2).Value = incidentDateTime;
                insertCmd.Parameters.Add("@Landmark", SqlDbType.NVarChar, 255).Value = (object?)landmark ?? DBNull.Value;
                insertCmd.Parameters.Add("@ChatSummary", SqlDbType.NVarChar, -1).Value = (object?)chatSummary ?? DBNull.Value;

                await using var reader = await insertCmd.ExecuteReaderAsync(cancellationToken);
                if (!await reader.ReadAsync(cancellationToken))
                {
                    await reader.CloseAsync();
                    await tx.RollbackAsync(cancellationToken);
                    throw new InvalidOperationException("The complaint could not be saved.");
                }

                complaintId = reader.GetInt32(0);
                createdAt = reader.GetDateTime(1);
            }

            // Route to the least-loaded active Mukhbir in the same area.
            const string mukhbirSql = """
                SELECT TOP (1) u.UserId, u.FullName
                FROM dbo.Users AS u
                WHERE u.Role = N'Mukhbir'
                  AND u.IsActive = 1
                  AND u.AreaId = @AreaId
                ORDER BY (
                    SELECT COUNT(*)
                    FROM dbo.MukhbirNotifications AS mn
                    WHERE mn.MukhbirUserId = u.UserId
                      AND mn.ResponseStatus = N'Pending'
                ) ASC, u.UserId ASC;
                """;

            int? mukhbirUserId = null;
            string? mukhbirName = null;
            int? notificationId = null;

            await using (var mukhbirCmd = new SqlCommand(mukhbirSql, connection, tx))
            {
                mukhbirCmd.Parameters.Add("@AreaId", SqlDbType.Int).Value = request.AreaId;
                await using var reader = await mukhbirCmd.ExecuteReaderAsync(cancellationToken);
                if (await reader.ReadAsync(cancellationToken))
                {
                    mukhbirUserId = reader.GetInt32(0);
                    mukhbirName = reader.GetString(1);
                }
            }

            if (mukhbirUserId.HasValue)
            {
                const string notifySql = """
                    INSERT INTO dbo.MukhbirNotifications (ComplaintId, MukhbirUserId, ResponseStatus)
                    OUTPUT INSERTED.NotificationId
                    VALUES (@ComplaintId, @MukhbirUserId, N'Pending');
                    """;

                await using var notifyCmd = new SqlCommand(notifySql, connection, tx);
                notifyCmd.Parameters.Add("@ComplaintId", SqlDbType.Int).Value = complaintId;
                notifyCmd.Parameters.Add("@MukhbirUserId", SqlDbType.Int).Value = mukhbirUserId.Value;
                var notifyResult = await notifyCmd.ExecuteScalarAsync(cancellationToken);
                notificationId = notifyResult is null || notifyResult == DBNull.Value
                    ? null
                    : Convert.ToInt32(notifyResult);

                const string appNotifySql = """
                    INSERT INTO dbo.AppNotifications (UserId, ReminderId, Message, IsRead)
                    VALUES (@UserId, NULL, @Message, 0);
                    """;

                await using var appNotifyCmd = new SqlCommand(appNotifySql, connection, tx);
                appNotifyCmd.Parameters.Add("@UserId", SqlDbType.Int).Value = mukhbirUserId.Value;
                appNotifyCmd.Parameters.Add("@Message", SqlDbType.NVarChar, 500).Value =
                    $"New complaint #{complaintId} in {areaName} is waiting for your verification.";
                await appNotifyCmd.ExecuteNonQueryAsync(cancellationToken);
            }

            await tx.CommitAsync(cancellationToken);

            return new ComplaintCreatedDto(
                ComplaintId: complaintId,
                Status: "Pending",
                NotificationId: notificationId,
                AssignedMukhbirUserId: mukhbirUserId,
                AssignedMukhbirName: mukhbirName,
                AreaName: areaName,
                CategoryName: categoryName,
                IncidentDateTime: incidentDateTime,
                CreatedAt: createdAt);
        }
        catch
        {
            if (tx.Connection is not null)
            {
                try
                {
                    await tx.RollbackAsync(cancellationToken);
                }
                catch
                {
                    // Ignore rollback errors when the transaction is already complete.
                }
            }

            throw;
        }
    }
}
