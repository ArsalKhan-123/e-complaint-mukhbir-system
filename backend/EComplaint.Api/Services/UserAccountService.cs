using System.Security.Claims;
using EComplaint.Api.DTOs;
using EComplaint.Api.Models;
using EComplaint.Api.Repositories;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Services;

public sealed class UserAccountService
{
    private readonly DatabaseConnectionFactory _dbFactory;
    private readonly ClerkDirectoryService _clerkDirectory;
    private readonly IHistoryAndAnalyticsService _historyService;

    public UserAccountService(
        DatabaseConnectionFactory dbFactory,
        ClerkDirectoryService clerkDirectory,
        IHistoryAndAnalyticsService historyService)
    {
        _dbFactory = dbFactory;
        _clerkDirectory = clerkDirectory;
        _historyService = historyService;
    }

    public async Task<UserProfileDto?> SyncCurrentUserAsync(
        string clerkUserId,
        ClaimsPrincipal principal,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(clerkUserId))
        {
            return null;
        }

        var existing = await ResolveExistingAsync(clerkUserId, cancellationToken);
        if (existing is not null)
        {
            return existing.Value.IsActive
                ? await GetProfileByUserIdAsync(existing.Value.UserId, cancellationToken)
                : null;
        }

        var directoryUser = await _clerkDirectory.GetUserAsync(clerkUserId, cancellationToken);
        var email = directoryUser?.Email;
        if (string.IsNullOrWhiteSpace(email))
        {
            email = principal.FindFirst("email")?.Value
                ?? principal.FindFirst("email_address")?.Value
                ?? principal.FindFirst(ClaimTypes.Email)?.Value;
        }

        var fullName = directoryUser?.FullName;
        if (string.IsNullOrWhiteSpace(fullName))
        {
            var claimName = principal.FindFirst("name")?.Value
                ?? principal.FindFirst("full_name")?.Value
                ?? string.Join(" ", new[]
                {
                    principal.FindFirst("first_name")?.Value,
                    principal.FindFirst("last_name")?.Value
                }.Where(part => !string.IsNullOrWhiteSpace(part))).Trim();
            fullName = string.IsNullOrWhiteSpace(claimName)
                ? (!string.IsNullOrWhiteSpace(email) ? email.Split('@')[0] : "Complainant")
                : claimName;
        }

        if (string.IsNullOrWhiteSpace(email))
        {
            email = $"{clerkUserId}@clerk.local";
        }

        const string insertSql = """
            IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = @ClerkUserId)
            BEGIN
                INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, CNIC, Phone, Email, Role, IsActive)
                VALUES (@ClerkUserId, NULL, @FullName, NULL, NULL, @Email, N'Complainant', 1);
            END

            SELECT UserId, IsActive FROM dbo.Users WHERE ClerkUserId = @ClerkUserId;
            """;

        try
        {
            await using var connection = _dbFactory.CreateConnection();
            await connection.OpenAsync(cancellationToken);

            await using var command = new SqlCommand(insertSql, connection);
            command.Parameters.Add("@ClerkUserId", System.Data.SqlDbType.NVarChar, 128).Value = clerkUserId;
            command.Parameters.Add("@FullName", System.Data.SqlDbType.NVarChar, 150).Value = Truncate(fullName, 150);
            command.Parameters.Add("@Email", System.Data.SqlDbType.NVarChar, 255).Value = Truncate(email, 255);

            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            if (!await reader.ReadAsync(cancellationToken))
            {
                return null;
            }

            var userId = reader.GetInt32(0);
            var isActive = reader.GetBoolean(1);
            await reader.CloseAsync();

            return isActive ? await GetProfileByUserIdAsync(userId, cancellationToken) : null;
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627)
        {
            var conflict = await ResolveExistingAsync(clerkUserId, cancellationToken);
            return conflict is { IsActive: true }
                ? await GetProfileByUserIdAsync(conflict.Value.UserId, cancellationToken)
                : null;
        }
    }

    public async Task<User?> ResolveOrProvisionCurrentUserAsync(
        string clerkUserId,
        ClaimsPrincipal principal,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(clerkUserId))
        {
            return null;
        }

        var existing = await _historyService.ResolveUserByClerkIdAsync(clerkUserId, cancellationToken);
        if (existing is not null)
        {
            return existing;
        }

        var synced = await SyncCurrentUserAsync(clerkUserId, principal, cancellationToken);
        if (synced is null)
        {
            return null;
        }

        return await _historyService.ResolveUserByClerkIdAsync(clerkUserId, cancellationToken);
    }

    public async Task<UserProfileDto?> GetProfileByUserIdAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                u.UserId, u.ClerkUserId, u.FullName, u.CNIC, u.Phone, u.Email, u.Role,
                u.IsActive, u.CreatedAt, u.AreaId,
                a.AreaName, a.StationName AS AreaStationName, a.StationAddress,
                po.OfficerId, po.BadgeNumber, po.Rank, po.StationName AS OfficerStationName
            FROM dbo.Users AS u
            LEFT JOIN dbo.Areas AS a ON a.AreaId = u.AreaId
            LEFT JOIN dbo.PoliceOfficers AS po ON po.UserId = u.UserId AND po.IsActive = 1
            WHERE u.UserId = @UserId AND u.IsActive = 1;
            """;

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@UserId", System.Data.SqlDbType.Int).Value = userId;

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
        {
            return null;
        }

        var officerStation = reader.IsDBNull(reader.GetOrdinal("OfficerStationName"))
            ? null
            : reader.GetString(reader.GetOrdinal("OfficerStationName"));
        var areaStation = reader.IsDBNull(reader.GetOrdinal("AreaStationName"))
            ? null
            : reader.GetString(reader.GetOrdinal("AreaStationName"));

        return new UserProfileDto(
            UserId: reader.GetInt32(reader.GetOrdinal("UserId")),
            ClerkUserId: reader.GetString(reader.GetOrdinal("ClerkUserId")),
            FullName: reader.GetString(reader.GetOrdinal("FullName")),
            Cnic: reader.IsDBNull(reader.GetOrdinal("CNIC")) ? null : reader.GetString(reader.GetOrdinal("CNIC")),
            Phone: reader.IsDBNull(reader.GetOrdinal("Phone")) ? null : reader.GetString(reader.GetOrdinal("Phone")),
            Email: reader.GetString(reader.GetOrdinal("Email")),
            Role: reader.GetString(reader.GetOrdinal("Role")),
            IsActive: reader.GetBoolean(reader.GetOrdinal("IsActive")),
            CreatedAt: reader.GetDateTime(reader.GetOrdinal("CreatedAt")),
            AreaId: reader.IsDBNull(reader.GetOrdinal("AreaId")) ? null : reader.GetInt32(reader.GetOrdinal("AreaId")),
            AreaName: reader.IsDBNull(reader.GetOrdinal("AreaName")) ? null : reader.GetString(reader.GetOrdinal("AreaName")),
            StationName: officerStation ?? areaStation,
            StationAddress: reader.IsDBNull(reader.GetOrdinal("StationAddress"))
                ? null
                : reader.GetString(reader.GetOrdinal("StationAddress")),
            OfficerId: reader.IsDBNull(reader.GetOrdinal("OfficerId")) ? null : reader.GetInt32(reader.GetOrdinal("OfficerId")),
            BadgeNumber: reader.IsDBNull(reader.GetOrdinal("BadgeNumber")) ? null : reader.GetString(reader.GetOrdinal("BadgeNumber")),
            Rank: reader.IsDBNull(reader.GetOrdinal("Rank")) ? null : reader.GetString(reader.GetOrdinal("Rank")));
    }

    public async Task<UserProfileDto?> UpdateProfileAsync(
        User currentUser,
        UpdateProfileRequest request,
        CancellationToken cancellationToken = default)
    {
        var existing = await GetProfileByUserIdAsync(currentUser.UserId, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        // null means "leave unchanged"; an empty/whitespace string clears the optional value.
        var cnic = request.Cnic is null
            ? existing.Cnic
            : string.IsNullOrWhiteSpace(request.Cnic) ? null : request.Cnic.Trim();
        var phone = request.Phone is null
            ? existing.Phone
            : string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim();

        if (cnic is { Length: > 25 } || phone is { Length: > 30 })
        {
            throw new ArgumentException("CNIC or phone value is too long.");
        }

        var areaId = existing.AreaId;
        if (currentUser is Complainant && request.AreaId.HasValue)
        {
            if (!await AreaExistsAsync(request.AreaId.Value, cancellationToken))
            {
                throw new ArgumentException("The selected area does not exist.");
            }

            areaId = request.AreaId.Value;
        }

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        const string sql = """
            UPDATE dbo.Users
            SET CNIC = @Cnic,
                Phone = @Phone,
                AreaId = CASE WHEN @CanSetArea = 1 THEN @AreaId ELSE AreaId END
            WHERE UserId = @UserId AND IsActive = 1;
            """;

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Cnic", System.Data.SqlDbType.NVarChar, 25).Value = (object?)cnic ?? DBNull.Value;
        command.Parameters.Add("@Phone", System.Data.SqlDbType.NVarChar, 30).Value = (object?)phone ?? DBNull.Value;
        command.Parameters.Add("@CanSetArea", System.Data.SqlDbType.Bit).Value = currentUser is Complainant;
        command.Parameters.Add("@AreaId", System.Data.SqlDbType.Int).Value = (object?)areaId ?? DBNull.Value;
        command.Parameters.Add("@UserId", System.Data.SqlDbType.Int).Value = currentUser.UserId;
        await command.ExecuteNonQueryAsync(cancellationToken);

        return await GetProfileByUserIdAsync(currentUser.UserId, cancellationToken);
    }

    public async Task<IReadOnlyList<AreaLookupDto>> GetAreasAsync(CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT AreaId, AreaName, StationName, StationAddress
            FROM dbo.Areas
            ORDER BY AreaName;
            """;

        var list = new List<AreaLookupDto>();
        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        await using var command = new SqlCommand(sql, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            list.Add(new AreaLookupDto(
                reader.GetInt32(0),
                reader.GetString(1),
                reader.GetString(2),
                reader.GetString(3)));
        }

        return list;
    }

    public async Task<IReadOnlyList<CategoryLookupDto>> GetCategoriesAsync(CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT CategoryId, CategoryName, SeverityLevel
            FROM dbo.CrimeCategories
            ORDER BY CategoryName;
            """;

        var list = new List<CategoryLookupDto>();
        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        await using var command = new SqlCommand(sql, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            list.Add(new CategoryLookupDto(
                reader.GetInt32(0),
                reader.GetString(1),
                reader.GetString(2)));
        }

        return list;
    }

    private async Task<(int UserId, bool IsActive)?> ResolveExistingAsync(
        string clerkUserId,
        CancellationToken cancellationToken)
    {
        const string sql = """
            SELECT UserId, IsActive
            FROM dbo.Users
            WHERE ClerkUserId = @ClerkUserId;
            """;

        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@ClerkUserId", System.Data.SqlDbType.NVarChar, 128).Value = clerkUserId;
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken)
            ? (reader.GetInt32(0), reader.GetBoolean(1))
            : null;
    }

    private async Task<bool> AreaExistsAsync(int areaId, CancellationToken cancellationToken)
    {
        const string sql = "SELECT COUNT(*) FROM dbo.Areas WHERE AreaId = @AreaId;";
        await using var connection = _dbFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@AreaId", System.Data.SqlDbType.Int).Value = areaId;
        return Convert.ToInt32(await command.ExecuteScalarAsync(cancellationToken)) > 0;
    }

    private static string Truncate(string value, int maxLength)
    {
        return value.Length <= maxLength ? value : value[..maxLength];
    }
}
