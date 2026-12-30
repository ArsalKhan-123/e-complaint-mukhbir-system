using System.Data;
using Microsoft.Data.SqlClient;
using EComplaint.Api.Models;
using EComplaint.Api.Repositories;

namespace EComplaint.Api.Services;

public class MukhbirFirService
{
    private readonly DatabaseConnectionFactory _dbFactory;

    public MukhbirFirService(DatabaseConnectionFactory dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<List<object>> GetAllMukhbirsAsync()
    {
        var list = new List<object>();

        const string sql = @"
            SELECT u.UserId, u.FullName, ISNULL(a.AreaName, 'Unassigned') AS AreaName
            FROM Users u
            LEFT JOIN Areas a ON u.AreaId = a.AreaId
            WHERE u.Role = 'Mukhbir' AND u.IsActive = 1
            ORDER BY u.UserId ASC;";

        using var conn = _dbFactory.CreateConnection();
        await conn.OpenAsync();

        using var cmd = new SqlCommand(sql, conn);
        using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            list.Add(new
            {
                userId = reader.GetInt32(0),
                fullName = reader.GetString(1),
                areaName = reader.GetString(2)
            });
        }

        return list;
    }

    public async Task<List<MukhbirNotification>> GetPendingNotificationsAsync(int mukhbirUserId)
    {
        var notifications = new List<MukhbirNotification>();

        const string sql = @"
            SELECT 
                mn.NotificationId,
                mn.ComplaintId,
                mn.MukhbirUserId,
                mn.ResponseStatus,
                mn.Remarks,
                mn.RespondedAt,
                mn.CreatedAt AS NotificationCreatedAt,
                c.Landmark,
                c.ChatSummary,
                c.IncidentDateTime,
                a.AreaName,
                f.FirNumber
            FROM MukhbirNotifications mn
            INNER JOIN Complaints c ON mn.ComplaintId = c.ComplaintId
            LEFT JOIN Areas a ON c.AreaId = a.AreaId
            LEFT JOIN FIRS f ON c.ComplaintId = f.ComplaintId
            WHERE mn.MukhbirUserId = @MukhbirUserId
            ORDER BY 
                CASE WHEN mn.ResponseStatus = 'Pending' THEN 0 ELSE 1 END,
                mn.NotificationId DESC;";

        using var conn = _dbFactory.CreateConnection();
        await conn.OpenAsync();

        using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("@MukhbirUserId", mukhbirUserId);

        using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            DateTime? incidentTime = reader.IsDBNull(reader.GetOrdinal("IncidentDateTime"))
                ? null
                : reader.GetDateTime(reader.GetOrdinal("IncidentDateTime"));

            notifications.Add(new MukhbirNotification
            {
                NotificationId = reader.GetInt32(reader.GetOrdinal("NotificationId")),
                ComplaintId = reader.GetInt32(reader.GetOrdinal("ComplaintId")),
                MukhbirUserId = reader.GetInt32(reader.GetOrdinal("MukhbirUserId")),
                ResponseStatus = reader.GetString(reader.GetOrdinal("ResponseStatus")),
                Remarks = reader.IsDBNull(reader.GetOrdinal("Remarks")) ? null : reader.GetString(reader.GetOrdinal("Remarks")),
                RespondedAt = reader.IsDBNull(reader.GetOrdinal("RespondedAt")) ? null : reader.GetDateTime(reader.GetOrdinal("RespondedAt")),
                CreatedAt = reader.GetDateTime(reader.GetOrdinal("NotificationCreatedAt")),
                Landmark = reader.IsDBNull(reader.GetOrdinal("Landmark")) ? null : reader.GetString(reader.GetOrdinal("Landmark")),
                ChatSummary = reader.IsDBNull(reader.GetOrdinal("ChatSummary")) ? null : reader.GetString(reader.GetOrdinal("ChatSummary")),
                IncidentDateTime = incidentTime,
                AreaName = reader.IsDBNull(reader.GetOrdinal("AreaName")) ? null : reader.GetString(reader.GetOrdinal("AreaName")),
                FirNumber = reader.IsDBNull(reader.GetOrdinal("FirNumber")) ? null : reader.GetString(reader.GetOrdinal("FirNumber"))
            });
        }

        return notifications;
    }

    public async Task<(bool Success, string Message, FirRecord? Fir)> VerifyAndGenerateFirAsync(
        int notificationId, int mukhbirUserId, string responseStatus, string? remarks)
    {
        if (string.IsNullOrWhiteSpace(remarks) || remarks.Trim().Length < 10)
        {
            return (false, "Field verification remarks are mandatory (minimum 10 characters).", null);
        }

        if (!string.Equals(responseStatus, "Verified", StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(responseStatus, "Rejected", StringComparison.OrdinalIgnoreCase))
        {
            return (false, "Invalid response status. Must be 'Verified' or 'Rejected'.", null);
        }

        bool isVerified = string.Equals(responseStatus, "Verified", StringComparison.OrdinalIgnoreCase);
        string notificationStatus = isVerified ? "Verified" : "Rejected";
        // Complaints.Status CHECK constraint only allows 'Pending' or 'Complete'
        string complaintStatus = "Complete";

        using var conn = _dbFactory.CreateConnection();
        await conn.OpenAsync();

        using var tx = conn.BeginTransaction();

        try
        {
            const string fetchSql = @"
                SELECT mn.ComplaintId, mn.MukhbirUserId, mn.ResponseStatus, a.StationName, a.StationAddress, c.ComplainantId, c.AreaId
                FROM MukhbirNotifications mn
                INNER JOIN Complaints c ON mn.ComplaintId = c.ComplaintId
                LEFT JOIN Areas a ON c.AreaId = a.AreaId
                WHERE mn.NotificationId = @NotificationId;";

            int complaintId;
            int assignedMukhbirId;
            string currentStatus;
            string stationName;
            string stationAddress;
            int complainantUserId;
            int complaintAreaId;

            using (var fetchCmd = new SqlCommand(fetchSql, conn, tx))
            {
                fetchCmd.Parameters.AddWithValue("@NotificationId", notificationId);
                using var reader = await fetchCmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    tx.Rollback();
                    return (false, "Notification record not found.", null);
                }

                complaintId = reader.GetInt32(0);
                assignedMukhbirId = reader.GetInt32(1);
                currentStatus = reader.GetString(2);
                stationName = reader.IsDBNull(3) ? "Assigned Police Station" : reader.GetString(3);
                stationAddress = reader.IsDBNull(4) ? "Sector Jurisdiction" : reader.GetString(4);
                complainantUserId = reader.GetInt32(5);
                complaintAreaId = reader.GetInt32(6);
            }

            if (assignedMukhbirId != mukhbirUserId)
            {
                tx.Rollback();
                return (false, "This alert is assigned to a different Mukhbir.", null);
            }

            if (!string.Equals(currentStatus, "Pending", StringComparison.OrdinalIgnoreCase))
            {
                tx.Rollback();
                return (false, $"Alert has already been processed (Status: {currentStatus}).", null);
            }

            const string updateNotifSql = @"
                UPDATE MukhbirNotifications
                SET ResponseStatus = @ResponseStatus,
                    Remarks = @Remarks,
                    RespondedAt = SYSUTCDATETIME()
                WHERE NotificationId = @NotificationId;";

            using (var updateNotifCmd = new SqlCommand(updateNotifSql, conn, tx))
            {
                updateNotifCmd.Parameters.AddWithValue("@ResponseStatus", notificationStatus);
                updateNotifCmd.Parameters.AddWithValue("@Remarks", remarks.Trim());
                updateNotifCmd.Parameters.AddWithValue("@NotificationId", notificationId);
                await updateNotifCmd.ExecuteNonQueryAsync();
            }

            const string updateCompSql = @"
                UPDATE Complaints
                SET Status = @Status
                WHERE ComplaintId = @ComplaintId;";

            using (var updateCompCmd = new SqlCommand(updateCompSql, conn, tx))
            {
                updateCompCmd.Parameters.AddWithValue("@Status", complaintStatus);
                updateCompCmd.Parameters.AddWithValue("@ComplaintId", complaintId);
                await updateCompCmd.ExecuteNonQueryAsync();
            }

            FirRecord? createdFir = null;

            if (isVerified)
            {
                string firNumber = $"FIR-{DateTime.UtcNow.Year}-{complaintId:D3}";
                string instruction = $"Verified by Area Mukhbir. Report to {stationName} ({stationAddress}) with original CNIC and evidence.";

                const string insertFirSql = @"
                    INSERT INTO FIRS (FirNumber, ComplaintId, VerifiedByMukhbirId, StationInstruction, RegisteredAt)
                    OUTPUT INSERTED.FirId, INSERTED.RegisteredAt
                    VALUES (@FirNumber, @ComplaintId, @VerifiedByMukhbirId, @StationInstruction, SYSUTCDATETIME());";

                using var insertFirCmd = new SqlCommand(insertFirSql, conn, tx);
                insertFirCmd.Parameters.AddWithValue("@FirNumber", firNumber);
                insertFirCmd.Parameters.AddWithValue("@ComplaintId", complaintId);
                insertFirCmd.Parameters.AddWithValue("@VerifiedByMukhbirId", mukhbirUserId);
                insertFirCmd.Parameters.AddWithValue("@StationInstruction", instruction);

                using (var firReader = await insertFirCmd.ExecuteReaderAsync())
                {
                    if (await firReader.ReadAsync())
                    {
                        createdFir = new FirRecord
                        {
                            FirId = firReader.GetInt32(0),
                            FirNumber = firNumber,
                            ComplaintId = complaintId,
                            VerifiedByMukhbirId = mukhbirUserId,
                            StationInstruction = instruction,
                            RegisteredAt = firReader.GetDateTime(1)
                        };
                    }
                }

                if (createdFir is not null)
                {
                    const string notifyOfficersSql = """
                        INSERT INTO dbo.AppNotifications (UserId, ReminderId, Message, IsRead)
                        SELECT u.UserId, NULL, @Message, 0
                        FROM dbo.Users AS u
                        INNER JOIN dbo.PoliceOfficers AS p ON p.UserId = u.UserId
                        WHERE u.Role = N'PoliceOfficer'
                          AND u.IsActive = 1
                          AND p.IsActive = 1
                          AND p.AreaId = @AreaId;
                        """;

                    await using var notifyCmd = new SqlCommand(notifyOfficersSql, conn, tx);
                    notifyCmd.Parameters.Add("@Message", SqlDbType.NVarChar, 500).Value =
                        $"New FIR {firNumber} (complaint #{complaintId}) for {stationName} is ready for scheduling.";
                    notifyCmd.Parameters.Add("@AreaId", SqlDbType.Int).Value = complaintAreaId;
                    await notifyCmd.ExecuteNonQueryAsync();
                }
            }

            string complainantMessage = isVerified
                ? createdFir is not null
                    ? $"Your complaint #{complaintId} has been verified by the Area Mukhbir. FIR {createdFir.FirNumber} has been registered at {stationName}."
                    : $"Your complaint #{complaintId} has been verified by the Area Mukhbir."
                : $"Your complaint #{complaintId} was rejected by the Area Mukhbir as a false report. Remarks: {remarks.Trim()}";
            if (complainantMessage.Length > 500)
            {
                complainantMessage = complainantMessage[..497] + "...";
            }

            const string notifyComplainantSql = """
                INSERT INTO dbo.AppNotifications (UserId, ReminderId, Message, IsRead)
                VALUES (@UserId, NULL, @Message, 0);
                """;

            await using (var complainantNotifyCmd = new SqlCommand(notifyComplainantSql, conn, tx))
            {
                complainantNotifyCmd.Parameters.Add("@UserId", SqlDbType.Int).Value = complainantUserId;
                complainantNotifyCmd.Parameters.Add("@Message", SqlDbType.NVarChar, 500).Value = complainantMessage;
                await complainantNotifyCmd.ExecuteNonQueryAsync();
            }

            tx.Commit();
            return (true,
                createdFir != null
                    ? "Complaint verified and official FIR generated successfully."
                    : "Alert dismissed as false alarm and logged in audit history.",
                createdFir);
        }
        catch (SqlException ex)
        {
            tx.Rollback();
            return (false, $"Database trigger/constraint blocked operation: {ex.Message}", null);
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return (false, $"Unexpected error: {ex.Message}", null);
        }
    }

    public async Task<(bool BlockedByTrigger, string Message)> TestTamperLockAsync(int complaintId)
    {
        using var conn = _dbFactory.CreateConnection();
        await conn.OpenAsync();

        const string statusSql = "SELECT Status FROM dbo.Complaints WHERE ComplaintId = @ComplaintId;";
        string? status;
        await using (var statusCmd = new SqlCommand(statusSql, conn))
        {
            statusCmd.Parameters.AddWithValue("@ComplaintId", complaintId);
            status = await statusCmd.ExecuteScalarAsync() as string;
        }

        if (status is null)
        {
            return (false, $"Complaint #{complaintId} not found.");
        }

        if (!string.Equals(status, "Complete", StringComparison.OrdinalIgnoreCase))
        {
            return (false, $"Complaint #{complaintId} is not locked yet. No data was changed.");
        }

        await using var tx = (SqlTransaction)await conn.BeginTransactionAsync();
        try
        {
            const string tamperSql = @"
                UPDATE Complaints
                SET ChatSummary = 'UNAUTHORIZED TAMPER ATTEMPT'
                WHERE ComplaintId = @ComplaintId;";

            await using var cmd = new SqlCommand(tamperSql, conn, tx);
            cmd.Parameters.AddWithValue("@ComplaintId", complaintId);
            int rows = await cmd.ExecuteNonQueryAsync();
            await tx.RollbackAsync();

            if (rows == 0)
            {
                return (false, $"Complaint #{complaintId} not found.");
            }

            return (false, $"Warning: the lock trigger did not block the test update. The change was rolled back.");
        }
        catch (SqlException ex)
        {
            try
            {
                await tx.RollbackAsync();
            }
            catch (InvalidOperationException)
            {
                // The trigger already rolled back the transaction.
            }
            catch (SqlException)
            {
                // The trigger already rolled back the transaction.
            }

            return (true, $"SQL Server Trigger (trg_LockVerifiedComplaint) Blocked Tampering: {ex.Message}");
        }
    }
}