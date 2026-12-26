using System.Data;
using EComplaint.Api.Models;
using EComplaint.Api.Repositories;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Services;

public sealed class NotificationService
{
    private readonly DatabaseConnectionFactory _dbFactory;

    public NotificationService(DatabaseConnectionFactory dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task AddNotificationAsync(
        int userId,
        int? reminderId,
        string message,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0 || string.IsNullOrWhiteSpace(message))
        {
            return;
        }

        const string sql = """
            INSERT INTO dbo.AppNotifications (UserId, ReminderId, Message, IsRead)
            VALUES (@UserId, @ReminderId, @Message, 0);
            """;

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
        command.Parameters.Add("@ReminderId", SqlDbType.Int).Value =
            reminderId.HasValue ? reminderId.Value : DBNull.Value;
        command.Parameters.Add("@Message", SqlDbType.NVarChar, 500).Value = message.Trim();
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<AppNotification>> GetAllNotificationsAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        return await QueryNotificationsAsync(
            """
            SELECT NotificationId, UserId, ReminderId, Message, IsRead, CreatedAt
            FROM dbo.AppNotifications
            WHERE UserId = @UserId
            ORDER BY CreatedAt DESC, NotificationId DESC;
            """,
            userId,
            cancellationToken);
    }

    public async Task<IReadOnlyList<AppNotification>> GetUnreadNotificationsAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        return await QueryNotificationsAsync(
            """
            SELECT NotificationId, UserId, ReminderId, Message, IsRead, CreatedAt
            FROM dbo.AppNotifications
            WHERE UserId = @UserId AND IsRead = 0
            ORDER BY CreatedAt DESC, NotificationId DESC;
            """,
            userId,
            cancellationToken);
    }

    public async Task<bool> MarkAsReadAsync(
        int userId,
        int notificationId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            UPDATE dbo.AppNotifications
            SET IsRead = 1
            WHERE NotificationId = @NotificationId AND UserId = @UserId;
            """;

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@NotificationId", SqlDbType.Int).Value = notificationId;
        command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
        return await command.ExecuteNonQueryAsync(cancellationToken) > 0;
    }

    public async Task<bool> DeleteNotificationAsync(
        int userId,
        int notificationId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            DELETE FROM dbo.AppNotifications
            WHERE NotificationId = @NotificationId AND UserId = @UserId;
            """;

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@NotificationId", SqlDbType.Int).Value = notificationId;
        command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
        return await command.ExecuteNonQueryAsync(cancellationToken) > 0;
    }

    private async Task<IReadOnlyList<AppNotification>> QueryNotificationsAsync(
        string sql,
        int userId,
        CancellationToken cancellationToken)
    {
        var list = new List<AppNotification>();

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            list.Add(new AppNotification
            {
                NotificationId = reader.GetInt32(reader.GetOrdinal("NotificationId")),
                UserId = reader.GetInt32(reader.GetOrdinal("UserId")),
                ReminderId = reader.IsDBNull(reader.GetOrdinal("ReminderId"))
                    ? null
                    : reader.GetInt32(reader.GetOrdinal("ReminderId")),
                Message = reader.GetString(reader.GetOrdinal("Message")),
                IsRead = reader.GetBoolean(reader.GetOrdinal("IsRead")),
                CreatedAt = reader.GetDateTime(reader.GetOrdinal("CreatedAt"))
            });
        }

        return list;
    }
}
