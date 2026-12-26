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
                SELECT mn.ComplaintId, mn.MukhbirUserId, mn.ResponseStatus, a.StationName, a.StationAddress
                FROM MukhbirNotifications mn
                INNER JOIN Complaints c ON mn.ComplaintId = c.ComplaintId
                LEFT JOIN Areas a ON c.AreaId = a.AreaId
                WHERE mn.NotificationId = @NotificationId;";

            int complaintId;
            int assignedMukhbirId;
            string currentStatus;
            string stationName;
            string stationAddress;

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

                using var firReader = await insertFirCmd.ExecuteReaderAsync();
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

        try
        {
            const string tamperSql = @"
                UPDATE Complaints
                SET ChatSummary = 'UNAUTHORIZED TAMPER ATTEMPT'
                WHERE ComplaintId = @ComplaintId;";

            using var cmd = new SqlCommand(tamperSql, conn);
            cmd.Parameters.AddWithValue("@ComplaintId", complaintId);
            int rows = await cmd.ExecuteNonQueryAsync();

            if (rows == 0)
            {
                return (false, $"Complaint #{complaintId} not found.");
            }

            return (false, $"Warning: Complaint #{complaintId} was modified (it was not in Complete state).");
        }
        catch (SqlException ex)
        {
            return (true, $"SQL Server Trigger (trg_LockVerifiedComplaint) Blocked Tampering: {ex.Message}");
        }
    }
}