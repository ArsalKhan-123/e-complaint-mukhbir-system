using System.Data;
using EComplaint.Api.DTOs;
using EComplaint.Api.Models;
using EComplaint.Api.Repositories;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Services;

/// <summary>
/// Read-only ADO.NET implementation of <see cref="IHistoryAndAnalyticsService"/>.
/// Uses strictly parameterized <c>SELECT</c> queries against <c>dbo.vw_FullCaseHistory</c>,
/// <c>dbo.vw_StationKPIs</c>, and base tables without mutating any data.
/// Demonstrates <b>Abstraction</b>, <b>Encapsulation</b> (private query/mapping helpers),
/// and <b>Polymorphism</b> (constructing concrete <see cref="User"/> subclasses).
/// </summary>
public sealed class HistoryAndAnalyticsService : IHistoryAndAnalyticsService
{
    private readonly DatabaseConnectionFactory _connectionFactory;

    public HistoryAndAnalyticsService(DatabaseConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory ?? throw new ArgumentNullException(nameof(connectionFactory));
    }

    /// <inheritdoc />
    public async Task<User?> ResolveUserByClerkIdAsync(
        string clerkUserId,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(clerkUserId))
        {
            return null;
        }

        const string sql = """
            SELECT
                u.UserId,
                u.ClerkUserId,
                u.AreaId,
                u.FullName,
                u.CNIC,
                u.Phone,
                u.Email,
                u.Role,
                u.IsActive,
                u.CreatedAt,
                po.OfficerId,
                po.AreaId AS OfficerAreaId,
                po.BadgeNumber,
                po.Rank,
                po.StationName
            FROM dbo.Users AS u
            LEFT JOIN dbo.PoliceOfficers AS po
                ON po.UserId = u.UserId AND po.IsActive = 1
            WHERE u.ClerkUserId = @ClerkUserId
              AND u.IsActive = 1;
            """;

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add(CreateParam("@ClerkUserId", SqlDbType.NVarChar, clerkUserId, 128));

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
        {
            return null;
        }

        return MapUserFromReader(reader);
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<HistoryItemDto>> GetComplainantHistoryAsync(
        int complainantUserId,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                ComplaintId, ComplainantId, ComplainantName, AreaId, AreaName, StationName,
                CategoryName, SeverityLevel, IncidentDateTime, Landmark, ComplaintStatus,
                DerivedLifecycleStatus, ComplaintCreatedAt,
                FirId, FirNumber, StationInstruction, FirRegisteredAt,
                NotificationId, MukhbirUserId, MukhbirName, MukhbirResponseStatus,
                MukhbirRemarks, MukhbirRespondedAt, NotificationCreatedAt,
                ScheduleId, AssignedOfficerId, OfficerName, BadgeNumber, OfficerRank,
                ScheduledDateTime, ScheduleType, CaseStatus,
                NextReminderAt, ReminderCount, ReminderStatus,
                EvidenceId, EvidenceFilePath, EvidenceFileType, EvidenceUploadedAt
            FROM dbo.vw_FullCaseHistory
            WHERE ComplainantId = @ComplainantUserId
            ORDER BY ComplaintCreatedAt DESC, ComplaintId DESC, EvidenceUploadedAt ASC, NotificationCreatedAt ASC;
            """;

        var rows = await QueryCaseHistoryRowsAsync(
            sql,
            [CreateIntParam("@ComplainantUserId", complainantUserId)],
            cancellationToken);

        return AggregateHistoryItems(rows, scopedMukhbirUserId: null);
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<HistoryItemDto>> GetMukhbirHistoryAsync(
        int mukhbirUserId,
        CancellationToken cancellationToken = default)
    {
        var user = await ResolveUserByUserIdAsync(mukhbirUserId, cancellationToken);
        if (user is not Mukhbir mukhbir || !mukhbir.AreaId.HasValue)
        {
            return Array.Empty<HistoryItemDto>();
        }

        const string sql = """
            SELECT
                ComplaintId, ComplainantId, ComplainantName, AreaId, AreaName, StationName,
                CategoryName, SeverityLevel, IncidentDateTime, Landmark, ComplaintStatus,
                DerivedLifecycleStatus, ComplaintCreatedAt,
                FirId, FirNumber, StationInstruction, FirRegisteredAt,
                NotificationId, MukhbirUserId, MukhbirName, MukhbirResponseStatus,
                MukhbirRemarks, MukhbirRespondedAt, NotificationCreatedAt,
                ScheduleId, AssignedOfficerId, OfficerName, BadgeNumber, OfficerRank,
                ScheduledDateTime, ScheduleType, CaseStatus,
                NextReminderAt, ReminderCount, ReminderStatus,
                EvidenceId, EvidenceFilePath, EvidenceFileType, EvidenceUploadedAt
            FROM dbo.vw_FullCaseHistory
            WHERE AreaId = @AreaId
            ORDER BY ComplaintCreatedAt DESC, ComplaintId DESC, NotificationCreatedAt DESC;
            """;

        var rows = await QueryCaseHistoryRowsAsync(
            sql,
            [CreateIntParam("@AreaId", mukhbir.AreaId.Value)],
            cancellationToken);

        return AggregateHistoryItems(rows, scopedMukhbirUserId: mukhbirUserId);
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<HistoryItemDto>> GetOfficerHistoryAsync(
        int officerUserId,
        CancellationToken cancellationToken = default)
    {
        var user = await ResolveUserByUserIdAsync(officerUserId, cancellationToken);
        if (user is not PoliceOfficer officer)
        {
            return Array.Empty<HistoryItemDto>();
        }

        const string sql = """
            SELECT
                ComplaintId, ComplainantId, ComplainantName, AreaId, AreaName, StationName,
                CategoryName, SeverityLevel, IncidentDateTime, Landmark, ComplaintStatus,
                DerivedLifecycleStatus, ComplaintCreatedAt,
                FirId, FirNumber, StationInstruction, FirRegisteredAt,
                NotificationId, MukhbirUserId, MukhbirName, MukhbirResponseStatus,
                MukhbirRemarks, MukhbirRespondedAt, NotificationCreatedAt,
                ScheduleId, AssignedOfficerId, OfficerName, BadgeNumber, OfficerRank,
                ScheduledDateTime, ScheduleType, CaseStatus,
                NextReminderAt, ReminderCount, ReminderStatus,
                EvidenceId, EvidenceFilePath, EvidenceFileType, EvidenceUploadedAt
            FROM dbo.vw_FullCaseHistory
            WHERE OfficerUserId = @OfficerUserId
               OR AreaStationName = @StationName
               OR StationName = @StationName
            ORDER BY
                CASE WHEN ScheduledDateTime IS NULL THEN 1 ELSE 0 END ASC,
                ScheduledDateTime ASC,
                ComplaintCreatedAt DESC,
                ComplaintId DESC;
            """;

        var rows = await QueryCaseHistoryRowsAsync(
            sql,
            [
                CreateIntParam("@OfficerUserId", officer.UserId),
                CreateParam("@StationName", SqlDbType.NVarChar, officer.StationName, 150)
            ],
            cancellationToken);

        return AggregateHistoryItems(rows, scopedMukhbirUserId: null);
    }

    /// <inheritdoc />
    public async Task<ComplaintTimelineResult> GetComplaintTimelineAsync(
        int complaintId,
        int requestingUserId,
        string role,
        CancellationToken cancellationToken = default)
    {
        var user = await ResolveUserByUserIdAsync(requestingUserId, cancellationToken);
        if (user is null || !string.Equals(user.Role, role, StringComparison.OrdinalIgnoreCase))
        {
            return new ComplaintTimelineResult(TimelineLookupStatus.Forbidden);
        }

        return await GetComplaintTimelineAsync(complaintId, user, cancellationToken);
    }

    /// <inheritdoc />
    public async Task<ComplaintTimelineResult> GetComplaintTimelineAsync(
        int complaintId,
        User requestingUser,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(requestingUser);

        const string sql = """
            SELECT
                ComplaintId, ComplainantId, ComplainantName, AreaId, AreaName,
                AreaStationName, StationName,
                CategoryName, SeverityLevel, IncidentDateTime, Landmark, ChatSummary,
                ComplaintStatus, DerivedLifecycleStatus, ComplaintCreatedAt,
                FirId, FirNumber, VerifiedByMukhbirId, VerifiedByMukhbirName,
                StationInstruction, FirRegisteredAt,
                NotificationId, MukhbirUserId, MukhbirName, MukhbirResponseStatus,
                MukhbirRemarks, MukhbirRespondedAt, NotificationCreatedAt,
                ScheduleId, AssignedOfficerId, OfficerUserId, OfficerName, BadgeNumber, OfficerRank,
                ScheduledDateTime, ScheduleType, CaseStatus, ScheduleCreatedAt,
                ReminderId, NextReminderAt, ReminderCount, ReminderStatus, ReminderCreatedAt,
                EvidenceId, EvidenceFilePath, EvidenceFileType, EvidenceUploadedAt
            FROM dbo.vw_FullCaseHistory
            WHERE ComplaintId = @ComplaintId;
            """;

        var rows = await QueryTimelineRowsAsync(sql, complaintId, cancellationToken);
        if (rows.Count == 0)
        {
            return new ComplaintTimelineResult(TimelineLookupStatus.NotFound);
        }

        if (!IsAuthorizedForComplaint(requestingUser, rows))
        {
            return new ComplaintTimelineResult(TimelineLookupStatus.Forbidden);
        }

        var timeline = BuildComplaintTimeline(rows);
        return new ComplaintTimelineResult(TimelineLookupStatus.Found, timeline);
    }

    /// <inheritdoc />
    public async Task<StationKpiDto?> GetStationKpisAsync(
        string stationName,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(stationName))
        {
            return null;
        }

        const string sql = """
            SELECT
                IsOverall,
                StationName,
                TotalComplaints,
                VerifiedFirCount,
                VerifiedFirRatePercent,
                FalseReportCount,
                FalseReportRejectionRatePercent,
                AvgMukhbirResponseMinutes,
                AvgMukhbirResponseHours,
                TotalScheduledCases,
                PendingCasesCount,
                CompletedCasesCount,
                CaseCompletionRatePercent
            FROM dbo.vw_StationKPIs
            WHERE IsOverall = 0
              AND StationName = @StationName;
            """;

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add(CreateParam("@StationName", SqlDbType.NVarChar, stationName, 150));

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? MapStationKpi(reader) : null;
    }

    /// <inheritdoc />
    public async Task<StationKpiDto?> GetOverallKpisAsync(CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                IsOverall,
                StationName,
                TotalComplaints,
                VerifiedFirCount,
                VerifiedFirRatePercent,
                FalseReportCount,
                FalseReportRejectionRatePercent,
                AvgMukhbirResponseMinutes,
                AvgMukhbirResponseHours,
                TotalScheduledCases,
                PendingCasesCount,
                CompletedCasesCount,
                CaseCompletionRatePercent
            FROM dbo.vw_StationKPIs
            WHERE IsOverall = 1;
            """;

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? MapStationKpi(reader) : null;
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<DashboardSummaryCardDto>> GetDashboardSummaryCardsAsync(
        int userId,
        string role,
        CancellationToken cancellationToken = default)
    {
        var user = await ResolveUserByUserIdAsync(userId, cancellationToken);
        if (user is null || !string.Equals(user.Role, role, StringComparison.OrdinalIgnoreCase))
        {
            return Array.Empty<DashboardSummaryCardDto>();
        }

        return user switch
        {
            Complainant c => await BuildComplainantSummaryCardsAsync(c.UserId, cancellationToken),
            Mukhbir m => await BuildMukhbirSummaryCardsAsync(m.UserId, m.AreaId, cancellationToken),
            PoliceOfficer o => await BuildOfficerSummaryCardsAsync(o.OfficerId, o.StationName, cancellationToken),
            _ => Array.Empty<DashboardSummaryCardDto>()
        };
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<ChartDataDto>> GetChartDataAsync(
        int userId,
        string role,
        CancellationToken cancellationToken = default)
    {
        var user = await ResolveUserByUserIdAsync(userId, cancellationToken);
        if (user is null || !string.Equals(user.Role, role, StringComparison.OrdinalIgnoreCase))
        {
            return Array.Empty<ChartDataDto>();
        }

        return user switch
        {
            Complainant c => await BuildComplainantChartsAsync(c.UserId, cancellationToken),
            Mukhbir m => await BuildMukhbirChartsAsync(m.UserId, m.AreaId, cancellationToken),
            PoliceOfficer o => await BuildOfficerChartsAsync(o.StationName, cancellationToken),
            _ => Array.Empty<ChartDataDto>()
        };
    }

    // -------------------------------------------------------------------------
    // Private Encapsulated Query & Mapping Helpers (Read-Only)
    // -------------------------------------------------------------------------

    private async Task<User?> ResolveUserByUserIdAsync(int userId, CancellationToken cancellationToken)
    {
        const string sql = """
            SELECT
                u.UserId,
                u.ClerkUserId,
                u.AreaId,
                u.FullName,
                u.CNIC,
                u.Phone,
                u.Email,
                u.Role,
                u.IsActive,
                u.CreatedAt,
                po.OfficerId,
                po.AreaId AS OfficerAreaId,
                po.BadgeNumber,
                po.Rank,
                po.StationName
            FROM dbo.Users AS u
            LEFT JOIN dbo.PoliceOfficers AS po
                ON po.UserId = u.UserId AND po.IsActive = 1
            WHERE u.UserId = @UserId
              AND u.IsActive = 1;
            """;

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add(CreateIntParam("@UserId", userId));

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? MapUserFromReader(reader) : null;
    }

    private static User? MapUserFromReader(SqlDataReader reader)
    {
        var userId = reader.GetInt32(reader.GetOrdinal("UserId"));
        var clerkUserId = reader.GetString(reader.GetOrdinal("ClerkUserId"));
        var areaId = GetInt32OrNull(reader, "AreaId");
        var fullName = reader.GetString(reader.GetOrdinal("FullName"));
        var cnic = GetStringOrNull(reader, "CNIC");
        var phone = GetStringOrNull(reader, "Phone");
        var email = reader.GetString(reader.GetOrdinal("Email"));
        var role = reader.GetString(reader.GetOrdinal("Role"));
        var isActive = reader.GetBoolean(reader.GetOrdinal("IsActive"));
        var createdAt = reader.GetDateTime(reader.GetOrdinal("CreatedAt"));

        return role switch
        {
            "Complainant" => new Complainant(userId, clerkUserId, fullName, cnic, phone, email, isActive, createdAt, areaId),
            "Mukhbir" => new Mukhbir(userId, clerkUserId, fullName, cnic, phone, email, isActive, createdAt, areaId),
            "PoliceOfficer" => CreatePoliceOfficerOrNull(
                reader, userId, clerkUserId, fullName, cnic, phone, email, isActive, createdAt, areaId),
            _ => null
        };
    }

    private static PoliceOfficer? CreatePoliceOfficerOrNull(
        SqlDataReader reader,
        int userId,
        string clerkUserId,
        string fullName,
        string? cnic,
        string? phone,
        string email,
        bool isActive,
        DateTime createdAt,
        int? userAreaId)
    {
        var officerId = GetInt32OrNull(reader, "OfficerId");
        var badgeNumber = GetStringOrNull(reader, "BadgeNumber");
        var rank = GetStringOrNull(reader, "Rank");
        var stationName = GetStringOrNull(reader, "StationName");
        var officerAreaId = GetInt32OrNull(reader, "OfficerAreaId") ?? userAreaId;

        if (!officerId.HasValue || string.IsNullOrWhiteSpace(badgeNumber) || string.IsNullOrWhiteSpace(stationName))
        {
            return null;
        }

        return new PoliceOfficer(
            userId,
            clerkUserId,
            fullName,
            cnic,
            phone,
            email,
            isActive,
            createdAt,
            officerId.Value,
            badgeNumber,
            rank ?? "Officer",
            stationName,
            officerAreaId);
    }

    private async Task<List<HistoryRow>> QueryCaseHistoryRowsAsync(
        string sql,
        IReadOnlyList<SqlParameter> parameters,
        CancellationToken cancellationToken)
    {
        var rows = new List<HistoryRow>();

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        foreach (var parameter in parameters)
        {
            command.Parameters.Add(parameter);
        }

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            rows.Add(new HistoryRow(
                ComplaintId: reader.GetInt32(reader.GetOrdinal("ComplaintId")),
                ComplainantId: reader.GetInt32(reader.GetOrdinal("ComplainantId")),
                ComplainantName: reader.GetString(reader.GetOrdinal("ComplainantName")),
                AreaId: reader.GetInt32(reader.GetOrdinal("AreaId")),
                AreaName: reader.GetString(reader.GetOrdinal("AreaName")),
                StationName: reader.GetString(reader.GetOrdinal("StationName")),
                CategoryName: reader.GetString(reader.GetOrdinal("CategoryName")),
                SeverityLevel: reader.GetString(reader.GetOrdinal("SeverityLevel")),
                IncidentDateTime: reader.GetDateTime(reader.GetOrdinal("IncidentDateTime")),
                Landmark: GetStringOrNull(reader, "Landmark"),
                ComplaintStatus: reader.GetString(reader.GetOrdinal("ComplaintStatus")),
                DerivedLifecycleStatus: reader.GetString(reader.GetOrdinal("DerivedLifecycleStatus")),
                ComplaintCreatedAt: reader.GetDateTime(reader.GetOrdinal("ComplaintCreatedAt")),
                FirId: GetInt32OrNull(reader, "FirId"),
                FirNumber: GetStringOrNull(reader, "FirNumber"),
                StationInstruction: GetStringOrNull(reader, "StationInstruction"),
                FirRegisteredAt: GetDateTimeOrNull(reader, "FirRegisteredAt"),
                NotificationId: GetInt32OrNull(reader, "NotificationId"),
                MukhbirUserId: GetInt32OrNull(reader, "MukhbirUserId"),
                MukhbirName: GetStringOrNull(reader, "MukhbirName"),
                MukhbirResponseStatus: GetStringOrNull(reader, "MukhbirResponseStatus"),
                MukhbirRemarks: GetStringOrNull(reader, "MukhbirRemarks"),
                MukhbirRespondedAt: GetDateTimeOrNull(reader, "MukhbirRespondedAt"),
                NotificationCreatedAt: GetDateTimeOrNull(reader, "NotificationCreatedAt"),
                ScheduleId: GetInt32OrNull(reader, "ScheduleId"),
                AssignedOfficerId: GetInt32OrNull(reader, "AssignedOfficerId"),
                OfficerName: GetStringOrNull(reader, "OfficerName"),
                BadgeNumber: GetStringOrNull(reader, "BadgeNumber"),
                OfficerRank: GetStringOrNull(reader, "OfficerRank"),
                ScheduledDateTime: GetDateTimeOrNull(reader, "ScheduledDateTime"),
                ScheduleType: GetStringOrNull(reader, "ScheduleType"),
                CaseStatus: GetStringOrNull(reader, "CaseStatus"),
                NextReminderAt: GetDateTimeOrNull(reader, "NextReminderAt"),
                ReminderCount: GetInt32OrNull(reader, "ReminderCount"),
                ReminderStatus: GetStringOrNull(reader, "ReminderStatus"),
                EvidenceId: GetInt32OrNull(reader, "EvidenceId"),
                EvidenceFilePath: GetStringOrNull(reader, "EvidenceFilePath"),
                EvidenceFileType: GetStringOrNull(reader, "EvidenceFileType"),
                EvidenceUploadedAt: GetDateTimeOrNull(reader, "EvidenceUploadedAt")));
        }

        return rows;
    }

    private static IReadOnlyList<HistoryItemDto> AggregateHistoryItems(
        List<HistoryRow> rows,
        int? scopedMukhbirUserId)
    {
        var grouped = rows
            .GroupBy(r => r.ComplaintId)
            .Select(group =>
            {
                var first = group.First();

                var evidence = group
                    .Where(r => r.EvidenceId.HasValue && !string.IsNullOrWhiteSpace(r.EvidenceFilePath))
                    .GroupBy(r => r.EvidenceId!.Value)
                    .Select(eg => eg.First())
                    .OrderBy(e => e.EvidenceUploadedAt ?? DateTime.MaxValue)
                    .Select(e => new EvidenceItemDto(
                        e.EvidenceId!.Value,
                        e.EvidenceFilePath!,
                        e.EvidenceFileType,
                        e.EvidenceUploadedAt ?? first.ComplaintCreatedAt))
                    .ToList();

                var notificationRow = scopedMukhbirUserId.HasValue
                    ? group
                        .Where(r => r.MukhbirUserId == scopedMukhbirUserId.Value && r.NotificationId.HasValue)
                        .OrderByDescending(r => r.MukhbirRespondedAt ?? r.NotificationCreatedAt)
                        .FirstOrDefault()
                    : group
                        .Where(r => r.NotificationId.HasValue)
                        .OrderByDescending(r => r.MukhbirRespondedAt ?? r.NotificationCreatedAt)
                        .FirstOrDefault();

                var scheduleRow = group
                    .Where(r => r.ScheduleId.HasValue)
                    .OrderByDescending(r => r.ScheduledDateTime)
                    .FirstOrDefault();

                var reminderRow = group
                    .Where(r => r.NextReminderAt.HasValue)
                    .OrderBy(r => r.NextReminderAt)
                    .FirstOrDefault();

                return new HistoryItemDto(
                    ComplaintId: first.ComplaintId,
                    ComplainantId: first.ComplainantId,
                    ComplainantName: first.ComplainantName,
                    AreaId: first.AreaId,
                    AreaName: first.AreaName,
                    StationName: scheduleRow?.StationName ?? first.StationName,
                    CategoryName: first.CategoryName,
                    SeverityLevel: first.SeverityLevel,
                    IncidentDateTime: first.IncidentDateTime,
                    Landmark: first.Landmark,
                    ComplaintStatus: first.ComplaintStatus,
                    DerivedLifecycleStatus: first.DerivedLifecycleStatus,
                    ComplaintCreatedAt: first.ComplaintCreatedAt,
                    FirId: first.FirId,
                    FirNumber: first.FirNumber,
                    StationInstruction: first.StationInstruction,
                    FirRegisteredAt: first.FirRegisteredAt,
                    NotificationId: notificationRow?.NotificationId,
                    MukhbirUserId: notificationRow?.MukhbirUserId,
                    MukhbirName: notificationRow?.MukhbirName,
                    MukhbirResponseStatus: notificationRow?.MukhbirResponseStatus,
                    MukhbirRemarks: notificationRow?.MukhbirRemarks,
                    MukhbirRespondedAt: notificationRow?.MukhbirRespondedAt,
                    NotificationCreatedAt: notificationRow?.NotificationCreatedAt,
                    ScheduleId: scheduleRow?.ScheduleId,
                    AssignedOfficerId: scheduleRow?.AssignedOfficerId,
                    OfficerName: scheduleRow?.OfficerName,
                    BadgeNumber: scheduleRow?.BadgeNumber,
                    OfficerRank: scheduleRow?.OfficerRank,
                    ScheduledDateTime: scheduleRow?.ScheduledDateTime,
                    ScheduleType: scheduleRow?.ScheduleType,
                    CaseStatus: scheduleRow?.CaseStatus,
                    NextReminderAt: reminderRow?.NextReminderAt,
                    ReminderCount: reminderRow?.ReminderCount,
                    ReminderStatus: reminderRow?.ReminderStatus,
                    EvidenceFiles: evidence);
            })
            .ToList();

        return grouped;
    }

    private async Task<List<TimelineRow>> QueryTimelineRowsAsync(
        string sql,
        int complaintId,
        CancellationToken cancellationToken)
    {
        var rows = new List<TimelineRow>();

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add(CreateIntParam("@ComplaintId", complaintId));

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            rows.Add(new TimelineRow(
                ComplaintId: reader.GetInt32(reader.GetOrdinal("ComplaintId")),
                ComplainantId: reader.GetInt32(reader.GetOrdinal("ComplainantId")),
                ComplainantName: reader.GetString(reader.GetOrdinal("ComplainantName")),
                AreaId: reader.GetInt32(reader.GetOrdinal("AreaId")),
                AreaName: reader.GetString(reader.GetOrdinal("AreaName")),
                AreaStationName: reader.GetString(reader.GetOrdinal("AreaStationName")),
                StationName: reader.GetString(reader.GetOrdinal("StationName")),
                CategoryName: reader.GetString(reader.GetOrdinal("CategoryName")),
                SeverityLevel: reader.GetString(reader.GetOrdinal("SeverityLevel")),
                IncidentDateTime: reader.GetDateTime(reader.GetOrdinal("IncidentDateTime")),
                Landmark: GetStringOrNull(reader, "Landmark"),
                ChatSummary: GetStringOrNull(reader, "ChatSummary"),
                ComplaintStatus: reader.GetString(reader.GetOrdinal("ComplaintStatus")),
                DerivedLifecycleStatus: reader.GetString(reader.GetOrdinal("DerivedLifecycleStatus")),
                ComplaintCreatedAt: reader.GetDateTime(reader.GetOrdinal("ComplaintCreatedAt")),
                FirId: GetInt32OrNull(reader, "FirId"),
                FirNumber: GetStringOrNull(reader, "FirNumber"),
                VerifiedByMukhbirId: GetInt32OrNull(reader, "VerifiedByMukhbirId"),
                VerifiedByMukhbirName: GetStringOrNull(reader, "VerifiedByMukhbirName"),
                StationInstruction: GetStringOrNull(reader, "StationInstruction"),
                FirRegisteredAt: GetDateTimeOrNull(reader, "FirRegisteredAt"),
                NotificationId: GetInt32OrNull(reader, "NotificationId"),
                MukhbirUserId: GetInt32OrNull(reader, "MukhbirUserId"),
                MukhbirName: GetStringOrNull(reader, "MukhbirName"),
                MukhbirResponseStatus: GetStringOrNull(reader, "MukhbirResponseStatus"),
                MukhbirRemarks: GetStringOrNull(reader, "MukhbirRemarks"),
                MukhbirRespondedAt: GetDateTimeOrNull(reader, "MukhbirRespondedAt"),
                NotificationCreatedAt: GetDateTimeOrNull(reader, "NotificationCreatedAt"),
                ScheduleId: GetInt32OrNull(reader, "ScheduleId"),
                AssignedOfficerId: GetInt32OrNull(reader, "AssignedOfficerId"),
                OfficerUserId: GetInt32OrNull(reader, "OfficerUserId"),
                OfficerName: GetStringOrNull(reader, "OfficerName"),
                BadgeNumber: GetStringOrNull(reader, "BadgeNumber"),
                OfficerRank: GetStringOrNull(reader, "OfficerRank"),
                ScheduledDateTime: GetDateTimeOrNull(reader, "ScheduledDateTime"),
                ScheduleType: GetStringOrNull(reader, "ScheduleType"),
                CaseStatus: GetStringOrNull(reader, "CaseStatus"),
                ScheduleCreatedAt: GetDateTimeOrNull(reader, "ScheduleCreatedAt"),
                ReminderId: GetInt32OrNull(reader, "ReminderId"),
                NextReminderAt: GetDateTimeOrNull(reader, "NextReminderAt"),
                ReminderCount: GetInt32OrNull(reader, "ReminderCount"),
                ReminderStatus: GetStringOrNull(reader, "ReminderStatus"),
                ReminderCreatedAt: GetDateTimeOrNull(reader, "ReminderCreatedAt"),
                EvidenceId: GetInt32OrNull(reader, "EvidenceId"),
                EvidenceFilePath: GetStringOrNull(reader, "EvidenceFilePath"),
                EvidenceFileType: GetStringOrNull(reader, "EvidenceFileType"),
                EvidenceUploadedAt: GetDateTimeOrNull(reader, "EvidenceUploadedAt")));
        }

        return rows;
    }

    private static bool IsAuthorizedForComplaint(User requestingUser, List<TimelineRow> rows)
    {
        var head = rows[0];

        return requestingUser switch
        {
            Complainant c => c.UserId == head.ComplainantId,
            Mukhbir m => (m.AreaId.HasValue && m.AreaId.Value == head.AreaId)
                         || rows.Any(r => r.MukhbirUserId == m.UserId || r.VerifiedByMukhbirId == m.UserId),
            PoliceOfficer o => rows.Any(r => r.OfficerUserId == o.UserId)
                               || string.Equals(o.StationName, head.AreaStationName, StringComparison.OrdinalIgnoreCase)
                               || string.Equals(o.StationName, head.StationName, StringComparison.OrdinalIgnoreCase),
            _ => false
        };
    }

    private static ComplaintTimelineDto BuildComplaintTimeline(List<TimelineRow> rows)
    {
        var head = rows[0];
        var events = new List<TimelineEventDto>
        {
            new(
                Timestamp: head.ComplaintCreatedAt,
                EventType: "ComplaintSubmitted",
                Title: "Complaint Submitted",
                Description: $"Filed for {head.CategoryName} ({head.SeverityLevel}) in {head.AreaName}.",
                ActorName: head.ComplainantName,
                ActorRole: "Complainant",
                StatusBadge: "Submitted",
                RelatedId: head.ComplaintId,
                FilePath: null)
        };

        var evidence = rows
            .Where(r => r.EvidenceId.HasValue && !string.IsNullOrWhiteSpace(r.EvidenceFilePath))
            .GroupBy(r => r.EvidenceId!.Value)
            .Select(g => g.First())
            .OrderBy(r => r.EvidenceUploadedAt ?? DateTime.MaxValue)
            .Select(r => new EvidenceItemDto(
                r.EvidenceId!.Value,
                r.EvidenceFilePath!,
                r.EvidenceFileType,
                r.EvidenceUploadedAt ?? head.ComplaintCreatedAt))
            .ToList();

        foreach (var item in evidence)
        {
            events.Add(new TimelineEventDto(
                Timestamp: item.UploadedAt,
                EventType: "EvidenceAttached",
                Title: "Evidence Attached",
                Description: string.IsNullOrWhiteSpace(item.FileType)
                    ? "Supporting evidence file uploaded."
                    : $"Evidence uploaded ({item.FileType}).",
                ActorName: head.ComplainantName,
                ActorRole: "Complainant",
                StatusBadge: "Evidence",
                RelatedId: item.EvidenceId,
                FilePath: item.FilePath));
        }

        var notifications = rows
            .Where(r => r.NotificationId.HasValue)
            .GroupBy(r => r.NotificationId!.Value)
            .Select(g => g.First())
            .OrderBy(r => r.NotificationCreatedAt ?? DateTime.MaxValue);

        foreach (var n in notifications)
        {
            if (n.NotificationCreatedAt.HasValue)
            {
                events.Add(new TimelineEventDto(
                    Timestamp: n.NotificationCreatedAt.Value,
                    EventType: "MukhbirNotified",
                    Title: "Area Mukhbir Notified",
                    Description: $"Verification request dispatched to Mukhbir {n.MukhbirName ?? "informant"}.",
                    ActorName: n.MukhbirName,
                    ActorRole: "Mukhbir",
                    StatusBadge: "Pending",
                    RelatedId: n.NotificationId,
                    FilePath: null));
            }

            if (n.MukhbirRespondedAt.HasValue && !string.IsNullOrWhiteSpace(n.MukhbirResponseStatus))
            {
                var eventType = n.MukhbirResponseStatus switch
                {
                    "Verified" => "MukhbirVerified",
                    "Rejected" or "Flagged" => "MukhbirFalseReport",
                    _ => "MukhbirResponded"
                };

                events.Add(new TimelineEventDto(
                    Timestamp: n.MukhbirRespondedAt.Value,
                    EventType: eventType,
                    Title: $"Mukhbir {n.MukhbirResponseStatus}",
                    Description: string.IsNullOrWhiteSpace(n.MukhbirRemarks)
                        ? $"Mukhbir marked complaint as {n.MukhbirResponseStatus}."
                        : n.MukhbirRemarks!,
                    ActorName: n.MukhbirName,
                    ActorRole: "Mukhbir",
                    StatusBadge: n.MukhbirResponseStatus,
                    RelatedId: n.NotificationId,
                    FilePath: null));
            }
        }

        if (head.FirId.HasValue && !string.IsNullOrWhiteSpace(head.FirNumber))
        {
            events.Add(new TimelineEventDto(
                Timestamp: head.FirRegisteredAt ?? head.ComplaintCreatedAt,
                EventType: "FirGenerated",
                Title: $"FIR Registered ({head.FirNumber})",
                Description: string.IsNullOrWhiteSpace(head.StationInstruction)
                    ? "Official FIR registered after Mukhbir verification."
                    : head.StationInstruction!,
                ActorName: head.VerifiedByMukhbirName,
                ActorRole: head.VerifiedByMukhbirName is not null ? "Mukhbir" : "System",
                StatusBadge: "Verified",
                RelatedId: head.FirId,
                FilePath: null));
        }

        var schedules = rows
            .Where(r => r.ScheduleId.HasValue)
            .GroupBy(r => r.ScheduleId!.Value)
            .Select(g => g.First())
            .OrderBy(r => r.ScheduleCreatedAt ?? r.ScheduledDateTime ?? DateTime.MaxValue)
            .ToList();

        foreach (var s in schedules)
        {
            var officerLabel = s.OfficerName is not null && s.BadgeNumber is not null
                ? $"{s.OfficerRank ?? "Officer"} {s.OfficerName} (Badge {s.BadgeNumber})"
                : s.OfficerName ?? "Assigned Officer";

            events.Add(new TimelineEventDto(
                Timestamp: s.ScheduleCreatedAt ?? s.ScheduledDateTime ?? head.ComplaintCreatedAt,
                EventType: "ScheduleCreated",
                Title: $"Officer Assigned & {s.ScheduleType ?? "Inquiry"} Scheduled",
                Description: $"Assigned to {officerLabel} for {s.ScheduledDateTime:yyyy-MM-dd HH:mm} UTC.",
                ActorName: s.OfficerName,
                ActorRole: "PoliceOfficer",
                StatusBadge: s.CaseStatus ?? "Pending",
                RelatedId: s.ScheduleId,
                FilePath: null));

            if (string.Equals(s.CaseStatus, "Completed", StringComparison.OrdinalIgnoreCase))
            {
                events.Add(new TimelineEventDto(
                    Timestamp: s.ScheduledDateTime ?? s.ScheduleCreatedAt ?? head.ComplaintCreatedAt,
                    EventType: "CaseCompleted",
                    Title: "Case Inquiry Completed",
                    Description: $"{s.ScheduleType ?? "Inquiry"} marked Completed by {officerLabel}.",
                    ActorName: s.OfficerName,
                    ActorRole: "PoliceOfficer",
                    StatusBadge: "Completed",
                    RelatedId: s.ScheduleId,
                    FilePath: null));
            }
        }

        var reminders = rows
            .Where(r => r.ReminderId.HasValue)
            .GroupBy(r => r.ReminderId!.Value)
            .Select(g => g.First())
            .OrderBy(r => r.ReminderCreatedAt ?? r.NextReminderAt ?? DateTime.MaxValue);

        foreach (var rem in reminders)
        {
            events.Add(new TimelineEventDto(
                Timestamp: rem.ReminderCreatedAt ?? rem.NextReminderAt ?? head.ComplaintCreatedAt,
                EventType: "CaseReminder",
                Title: $"Case Reminder ({rem.ReminderStatus ?? "Active"})",
                Description: $"Next reminder at {rem.NextReminderAt:yyyy-MM-dd HH:mm} UTC (sent {rem.ReminderCount ?? 0} times).",
                ActorName: null,
                ActorRole: "System",
                StatusBadge: rem.ReminderStatus ?? "Active",
                RelatedId: rem.ReminderId,
                FilePath: null));
        }

        var primarySchedule = schedules.OrderByDescending(s => s.ScheduledDateTime).FirstOrDefault();

        return new ComplaintTimelineDto(
            ComplaintId: head.ComplaintId,
            ComplainantId: head.ComplainantId,
            ComplainantName: head.ComplainantName,
            AreaId: head.AreaId,
            AreaName: head.AreaName,
            StationName: primarySchedule?.StationName ?? head.AreaStationName,
            CategoryName: head.CategoryName,
            SeverityLevel: head.SeverityLevel,
            IncidentDateTime: head.IncidentDateTime,
            Landmark: head.Landmark,
            ChatSummary: head.ChatSummary,
            ComplaintStatus: head.ComplaintStatus,
            DerivedLifecycleStatus: head.DerivedLifecycleStatus,
            ComplaintCreatedAt: head.ComplaintCreatedAt,
            FirId: head.FirId,
            FirNumber: head.FirNumber,
            FirRegisteredAt: head.FirRegisteredAt,
            AssignedOfficerName: primarySchedule?.OfficerName,
            AssignedOfficerBadge: primarySchedule?.BadgeNumber,
            Evidence: evidence,
            Events: events.OrderBy(e => e.Timestamp).ToList());
    }

    private async Task<IReadOnlyList<DashboardSummaryCardDto>> BuildComplainantSummaryCardsAsync(
        int complainantUserId,
        CancellationToken cancellationToken)
    {
        // SQL Server does not allow subqueries inside aggregate expressions (error 130),
        // so the per-complaint verification flag is computed first and aggregated afterwards.
        const string sql = """
            WITH ComplaintRows AS (
                SELECT
                    c.ComplaintId,
                    f.FirId,
                    cs.ScheduleId,
                    cs.CaseStatus,
                    CASE WHEN f.FirId IS NULL AND NOT EXISTS (
                        SELECT 1 FROM dbo.MukhbirNotifications mn
                        WHERE mn.ComplaintId = c.ComplaintId AND mn.ResponseStatus IN (N'Rejected', N'Flagged')
                    ) THEN 1 ELSE 0 END AS IsPendingVerification
                FROM dbo.Complaints AS c
                LEFT JOIN dbo.FIRS AS f ON f.ComplaintId = c.ComplaintId
                LEFT JOIN dbo.CaseSchedules AS cs ON cs.FirId = f.FirId
                WHERE c.ComplainantId = @UserId
            )
            SELECT
                COUNT(DISTINCT ComplaintId) AS TotalComplaints,
                COUNT(DISTINCT CASE WHEN IsPendingVerification = 1 THEN ComplaintId END) AS PendingComplaints,
                COUNT(DISTINCT FirId) AS RegisteredFirs,
                COUNT(DISTINCT CASE WHEN CaseStatus = N'Pending' THEN ScheduleId END) AS UpcomingSchedules
            FROM ComplaintRows;
            """;

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add(CreateIntParam("@UserId", complainantUserId));
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);

        if (!await reader.ReadAsync(cancellationToken))
        {
            return Array.Empty<DashboardSummaryCardDto>();
        }

        return
        [
            new("total-complaints", "My Complaints", reader.GetInt32(0).ToString(), Subtitle: "Total filed cases"),
            new("pending-complaints", "Pending Verification", reader.GetInt32(1).ToString(), Subtitle: "Awaiting Mukhbir check"),
            new("registered-firs", "Registered FIRs", reader.GetInt32(2).ToString(), Subtitle: "Verified official FIRs"),
            new("upcoming-schedules", "Active Schedules", reader.GetInt32(3).ToString(), Subtitle: "Pending officer inquiries")
        ];
    }

    private async Task<IReadOnlyList<DashboardSummaryCardDto>> BuildMukhbirSummaryCardsAsync(
        int mukhbirUserId,
        int? areaId,
        CancellationToken cancellationToken)
    {
        if (!areaId.HasValue)
        {
            return Array.Empty<DashboardSummaryCardDto>();
        }

        const string sql = """
            SELECT
                (SELECT COUNT(*) FROM dbo.MukhbirNotifications mn
                 INNER JOIN dbo.Complaints c ON c.ComplaintId = mn.ComplaintId
                 WHERE mn.MukhbirUserId = @UserId AND mn.ResponseStatus = N'Pending') AS PendingNotifications,
                (SELECT COUNT(*) FROM dbo.MukhbirNotifications mn
                 WHERE mn.MukhbirUserId = @UserId AND mn.ResponseStatus = N'Verified') AS VerifiedCount,
                (SELECT COUNT(*) FROM dbo.MukhbirNotifications mn
                 WHERE mn.MukhbirUserId = @UserId AND mn.ResponseStatus IN (N'Rejected', N'Flagged')) AS RejectedOrFlaggedCount,
                (SELECT CAST(COALESCE(AVG(
                    CASE WHEN mn.RespondedAt IS NOT NULL AND mn.RespondedAt >= mn.CreatedAt
                    THEN CAST(DATEDIFF(SECOND, mn.CreatedAt, mn.RespondedAt) AS FLOAT) / 60.0 END
                 ), 0.0) AS DECIMAL(10, 1))
                 FROM dbo.MukhbirNotifications mn
                 WHERE mn.MukhbirUserId = @UserId) AS AvgResponseMinutes,
                (SELECT COUNT(*) FROM dbo.Complaints c WHERE c.AreaId = @AreaId) AS AreaTotalComplaints;
            """;

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add(CreateIntParam("@UserId", mukhbirUserId));
        command.Parameters.Add(CreateIntParam("@AreaId", areaId.Value));
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);

        if (!await reader.ReadAsync(cancellationToken))
        {
            return Array.Empty<DashboardSummaryCardDto>();
        }

        var avgMins = reader.GetDecimal(3);
        var areaTotal = reader.GetInt32(4);

        return
        [
            new("pending-verifications", "Pending Verifications", reader.GetInt32(0).ToString(), Subtitle: $"Area complaints: {areaTotal}"),
            new("verified-decisions", "Verified by Me", reader.GetInt32(1).ToString(), Subtitle: "Confirmed complaints"),
            new("rejected-decisions", "Rejected / Flagged", reader.GetInt32(2).ToString(), Subtitle: "False report flags"),
            new("avg-response-time", "Avg Response Time", avgMins.ToString("0.0"), Unit: "min", Subtitle: "Notification turnaround")
        ];
    }

    private async Task<IReadOnlyList<DashboardSummaryCardDto>> BuildOfficerSummaryCardsAsync(
        int officerId,
        string stationName,
        CancellationToken cancellationToken)
    {
        var kpi = await GetStationKpisAsync(stationName, cancellationToken);

        const string officerSql = """
            SELECT
                COUNT(CASE WHEN cs.CaseStatus = N'Pending' THEN 1 END) AS MyPendingCases,
                COUNT(CASE WHEN cs.CaseStatus = N'Completed' THEN 1 END) AS MyCompletedCases
            FROM dbo.CaseSchedules AS cs
            WHERE cs.AssignedOfficerId = @OfficerId;
            """;

        int myPending = 0;
        int myCompleted = 0;

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        await using var command = new SqlCommand(officerSql, connection);
        command.Parameters.Add(CreateIntParam("@OfficerId", officerId));
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (await reader.ReadAsync(cancellationToken))
        {
            myPending = reader.GetInt32(0);
            myCompleted = reader.GetInt32(1);
        }

        return
        [
            new("station-complaints", "Station Complaints", (kpi?.TotalComplaints ?? 0).ToString(), Subtitle: stationName),
            new("verified-fir-rate", "Verified FIR Rate", (kpi?.VerifiedFirRatePercent ?? 0m).ToString("0.##"), Unit: "%", Subtitle: $"{kpi?.VerifiedFirCount ?? 0} FIRs generated"),
            new("my-assigned-pending", "My Pending Inquiries", myPending.ToString(), Subtitle: $"{myCompleted} completed by me"),
            new("station-case-completion", "Station Completion", (kpi?.CaseCompletionRatePercent ?? 0m).ToString("0.##"), Unit: "%", Subtitle: $"{kpi?.PendingCasesCount ?? 0} pending / {kpi?.CompletedCasesCount ?? 0} completed")
        ];
    }

    private async Task<IReadOnlyList<ChartDataDto>> BuildComplainantChartsAsync(
        int complainantUserId,
        CancellationToken cancellationToken)
    {
        // SQL Server rejects subqueries in GROUP BY expressions (error 144), so the lifecycle
        // label is projected in a CTE and grouped on the resulting column.
        const string statusSql = """
            WITH ComplaintLifecycle AS (
                SELECT
                    CASE
                        WHEN EXISTS (
                            SELECT 1 FROM dbo.CaseSchedules cs
                            INNER JOIN dbo.FIRS f2 ON f2.FirId = cs.FirId
                            WHERE f2.ComplaintId = c.ComplaintId AND cs.CaseStatus = N'Completed'
                        ) THEN N'Completed'
                        WHEN f.FirId IS NOT NULL THEN N'Verified'
                        WHEN EXISTS (
                            SELECT 1 FROM dbo.MukhbirNotifications mn
                            WHERE mn.ComplaintId = c.ComplaintId AND mn.ResponseStatus IN (N'Rejected', N'Flagged')
                        ) THEN N'FalseReport'
                        ELSE N'Pending'
                    END AS LifecycleLabel
                FROM dbo.Complaints AS c
                LEFT JOIN dbo.FIRS AS f ON f.ComplaintId = c.ComplaintId
                WHERE c.ComplainantId = @UserId
            )
            SELECT LifecycleLabel, COUNT(*) AS TotalCount
            FROM ComplaintLifecycle
            GROUP BY LifecycleLabel;
            """;

        const string categorySql = """
            SELECT cc.CategoryName, COUNT(*) AS TotalCount
            FROM dbo.Complaints AS c
            INNER JOIN dbo.CrimeCategories AS cc ON cc.CategoryId = c.CatId
            WHERE c.ComplainantId = @UserId
            GROUP BY cc.CategoryName
            ORDER BY TotalCount DESC, cc.CategoryName ASC;
            """;

        const string monthlySql = """
            SELECT CONVERT(CHAR(7), c.CreatedAt, 120) AS MonthKey, COUNT(*) AS TotalCount
            FROM dbo.Complaints AS c
            WHERE c.ComplainantId = @UserId
            GROUP BY CONVERT(CHAR(7), c.CreatedAt, 120)
            ORDER BY MonthKey ASC;
            """;

        var statusChart = await QuerySingleSeriesChartAsync(
            statusSql,
            [CreateIntParam("@UserId", complainantUserId)],
            "complainant-status",
            "My Complaints by Status",
            "donut",
            "Complaints",
            cancellationToken);

        var categoryChart = await QuerySingleSeriesChartAsync(
            categorySql,
            [CreateIntParam("@UserId", complainantUserId)],
            "complainant-categories",
            "My Complaints by Crime Category",
            "bar",
            "Complaints",
            cancellationToken);

        var monthlyChart = await QuerySingleSeriesChartAsync(
            monthlySql,
            [CreateIntParam("@UserId", complainantUserId)],
            "complainant-monthly",
            "Monthly Submissions",
            "bar",
            "Submissions",
            cancellationToken);

        return [statusChart, categoryChart, monthlyChart];
    }

    private async Task<IReadOnlyList<ChartDataDto>> BuildMukhbirChartsAsync(
        int mukhbirUserId,
        int? areaId,
        CancellationToken cancellationToken)
    {
        if (!areaId.HasValue)
        {
            return Array.Empty<ChartDataDto>();
        }

        const string responseSql = """
            SELECT mn.ResponseStatus, COUNT(*) AS TotalCount
            FROM dbo.MukhbirNotifications AS mn
            WHERE mn.MukhbirUserId = @UserId
            GROUP BY mn.ResponseStatus
            ORDER BY TotalCount DESC;
            """;

        const string areaCategorySql = """
            SELECT cc.CategoryName, COUNT(*) AS TotalCount
            FROM dbo.Complaints AS c
            INNER JOIN dbo.CrimeCategories AS cc ON cc.CategoryId = c.CatId
            WHERE c.AreaId = @AreaId
            GROUP BY cc.CategoryName
            ORDER BY TotalCount DESC, cc.CategoryName ASC;
            """;

        const string areaMonthlySql = """
            SELECT CONVERT(CHAR(7), c.CreatedAt, 120) AS MonthKey, COUNT(*) AS TotalCount
            FROM dbo.Complaints AS c
            WHERE c.AreaId = @AreaId
            GROUP BY CONVERT(CHAR(7), c.CreatedAt, 120)
            ORDER BY MonthKey ASC;
            """;

        var responseChart = await QuerySingleSeriesChartAsync(
            responseSql,
            [CreateIntParam("@UserId", mukhbirUserId)],
            "mukhbir-responses",
            "My Verification Outcomes",
            "donut",
            "Responses",
            cancellationToken);

        var areaCategoryChart = await QuerySingleSeriesChartAsync(
            areaCategorySql,
            [CreateIntParam("@AreaId", areaId.Value)],
            "area-categories",
            "Area Complaints by Category",
            "bar",
            "Complaints",
            cancellationToken);

        var areaMonthlyChart = await QuerySingleSeriesChartAsync(
            areaMonthlySql,
            [CreateIntParam("@AreaId", areaId.Value)],
            "area-monthly",
            "Monthly Area Complaint Volume",
            "bar",
            "Complaints",
            cancellationToken);

        return [responseChart, areaCategoryChart, areaMonthlyChart];
    }

    private async Task<IReadOnlyList<ChartDataDto>> BuildOfficerChartsAsync(
        string stationName,
        CancellationToken cancellationToken)
    {
        var kpi = await GetStationKpisAsync(stationName, cancellationToken);

        var verificationChart = new ChartDataDto(
            ChartKey: "station-verification-mix",
            Title: "Verified FIRs vs False Reports",
            ChartType: "donut",
            Labels: ["Verified FIRs", "False Reports", "Pending / Other"],
            Series:
            [
                new ChartSeriesDto(
                    "Complaints",
                    [
                        kpi?.VerifiedFirCount ?? 0,
                        kpi?.FalseReportCount ?? 0,
                        Math.Max(0, (kpi?.TotalComplaints ?? 0) - (kpi?.VerifiedFirCount ?? 0) - (kpi?.FalseReportCount ?? 0))
                    ])
            ]);

        var scheduleChart = new ChartDataDto(
            ChartKey: "station-schedule-status",
            Title: "Pending vs Completed Case Schedules",
            ChartType: "bar",
            Labels: ["Pending", "Completed"],
            Series:
            [
                new ChartSeriesDto(
                    "Case Schedules",
                    [kpi?.PendingCasesCount ?? 0, kpi?.CompletedCasesCount ?? 0])
            ]);

        const string categorySql = """
            SELECT cc.CategoryName, COUNT(*) AS TotalCount
            FROM dbo.Complaints AS c
            INNER JOIN dbo.Areas AS a ON a.AreaId = c.AreaId
            INNER JOIN dbo.CrimeCategories AS cc ON cc.CategoryId = c.CatId
            WHERE a.StationName = @StationName
            GROUP BY cc.CategoryName
            ORDER BY TotalCount DESC, cc.CategoryName ASC;
            """;

        const string monthlySql = """
            SELECT CONVERT(CHAR(7), c.CreatedAt, 120) AS MonthKey, COUNT(*) AS TotalCount
            FROM dbo.Complaints AS c
            INNER JOIN dbo.Areas AS a ON a.AreaId = c.AreaId
            WHERE a.StationName = @StationName
            GROUP BY CONVERT(CHAR(7), c.CreatedAt, 120)
            ORDER BY MonthKey ASC;
            """;

        var categoryChart = await QuerySingleSeriesChartAsync(
            categorySql,
            [CreateParam("@StationName", SqlDbType.NVarChar, stationName, 150)],
            "station-categories",
            "Station Complaints by Crime Category",
            "bar",
            "Complaints",
            cancellationToken);

        var monthlyChart = await QuerySingleSeriesChartAsync(
            monthlySql,
            [CreateParam("@StationName", SqlDbType.NVarChar, stationName, 150)],
            "station-monthly",
            "Monthly Station Complaints",
            "bar",
            "Complaints",
            cancellationToken);

        return [verificationChart, scheduleChart, categoryChart, monthlyChart];
    }

    private async Task<ChartDataDto> QuerySingleSeriesChartAsync(
        string sql,
        IReadOnlyList<SqlParameter> parameters,
        string chartKey,
        string title,
        string chartType,
        string seriesName,
        CancellationToken cancellationToken)
    {
        var labels = new List<string>();
        var values = new List<decimal>();

        await using var connection = _connectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);

        await using var command = new SqlCommand(sql, connection);
        foreach (var parameter in parameters)
        {
            command.Parameters.Add(parameter);
        }

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            labels.Add(reader.IsDBNull(0) ? "Unknown" : reader.GetString(0));
            values.Add(reader.IsDBNull(1) ? 0m : Convert.ToDecimal(reader.GetValue(1)));
        }

        return new ChartDataDto(
            ChartKey: chartKey,
            Title: title,
            ChartType: chartType,
            Labels: labels,
            Series: [new ChartSeriesDto(seriesName, values)]);
    }

    private static StationKpiDto MapStationKpi(SqlDataReader reader) => new(
        IsOverall: reader.GetBoolean(reader.GetOrdinal("IsOverall")),
        StationName: reader.GetString(reader.GetOrdinal("StationName")),
        TotalComplaints: reader.GetInt32(reader.GetOrdinal("TotalComplaints")),
        VerifiedFirCount: reader.GetInt32(reader.GetOrdinal("VerifiedFirCount")),
        VerifiedFirRatePercent: reader.GetDecimal(reader.GetOrdinal("VerifiedFirRatePercent")),
        FalseReportCount: reader.GetInt32(reader.GetOrdinal("FalseReportCount")),
        FalseReportRejectionRatePercent: reader.GetDecimal(reader.GetOrdinal("FalseReportRejectionRatePercent")),
        AvgMukhbirResponseMinutes: reader.GetDecimal(reader.GetOrdinal("AvgMukhbirResponseMinutes")),
        AvgMukhbirResponseHours: reader.GetDecimal(reader.GetOrdinal("AvgMukhbirResponseHours")),
        TotalScheduledCases: reader.GetInt32(reader.GetOrdinal("TotalScheduledCases")),
        PendingCasesCount: reader.GetInt32(reader.GetOrdinal("PendingCasesCount")),
        CompletedCasesCount: reader.GetInt32(reader.GetOrdinal("CompletedCasesCount")),
        CaseCompletionRatePercent: reader.GetDecimal(reader.GetOrdinal("CaseCompletionRatePercent")));

    private static SqlParameter CreateIntParam(string name, int value) =>
        new(name, SqlDbType.Int) { Value = value };

    private static SqlParameter CreateParam(string name, SqlDbType type, string value, int size) =>
        new(name, type, size) { Value = value };

    private static string? GetStringOrNull(SqlDataReader reader, string column)
    {
        var ordinal = reader.GetOrdinal(column);
        return reader.IsDBNull(ordinal) ? null : reader.GetString(ordinal);
    }

    private static int? GetInt32OrNull(SqlDataReader reader, string column)
    {
        var ordinal = reader.GetOrdinal(column);
        return reader.IsDBNull(ordinal) ? null : reader.GetInt32(ordinal);
    }

    private static DateTime? GetDateTimeOrNull(SqlDataReader reader, string column)
    {
        var ordinal = reader.GetOrdinal(column);
        return reader.IsDBNull(ordinal) ? null : reader.GetDateTime(ordinal);
    }

    private sealed record HistoryRow(
        int ComplaintId,
        int ComplainantId,
        string ComplainantName,
        int AreaId,
        string AreaName,
        string StationName,
        string CategoryName,
        string SeverityLevel,
        DateTime IncidentDateTime,
        string? Landmark,
        string ComplaintStatus,
        string DerivedLifecycleStatus,
        DateTime ComplaintCreatedAt,
        int? FirId,
        string? FirNumber,
        string? StationInstruction,
        DateTime? FirRegisteredAt,
        int? NotificationId,
        int? MukhbirUserId,
        string? MukhbirName,
        string? MukhbirResponseStatus,
        string? MukhbirRemarks,
        DateTime? MukhbirRespondedAt,
        DateTime? NotificationCreatedAt,
        int? ScheduleId,
        int? AssignedOfficerId,
        string? OfficerName,
        string? BadgeNumber,
        string? OfficerRank,
        DateTime? ScheduledDateTime,
        string? ScheduleType,
        string? CaseStatus,
        DateTime? NextReminderAt,
        int? ReminderCount,
        string? ReminderStatus,
        int? EvidenceId,
        string? EvidenceFilePath,
        string? EvidenceFileType,
        DateTime? EvidenceUploadedAt);

    private sealed record TimelineRow(
        int ComplaintId,
        int ComplainantId,
        string ComplainantName,
        int AreaId,
        string AreaName,
        string AreaStationName,
        string StationName,
        string CategoryName,
        string SeverityLevel,
        DateTime IncidentDateTime,
        string? Landmark,
        string? ChatSummary,
        string ComplaintStatus,
        string DerivedLifecycleStatus,
        DateTime ComplaintCreatedAt,
        int? FirId,
        string? FirNumber,
        int? VerifiedByMukhbirId,
        string? VerifiedByMukhbirName,
        string? StationInstruction,
        DateTime? FirRegisteredAt,
        int? NotificationId,
        int? MukhbirUserId,
        string? MukhbirName,
        string? MukhbirResponseStatus,
        string? MukhbirRemarks,
        DateTime? MukhbirRespondedAt,
        DateTime? NotificationCreatedAt,
        int? ScheduleId,
        int? AssignedOfficerId,
        int? OfficerUserId,
        string? OfficerName,
        string? BadgeNumber,
        string? OfficerRank,
        DateTime? ScheduledDateTime,
        string? ScheduleType,
        string? CaseStatus,
        DateTime? ScheduleCreatedAt,
        int? ReminderId,
        DateTime? NextReminderAt,
        int? ReminderCount,
        string? ReminderStatus,
        DateTime? ReminderCreatedAt,
        int? EvidenceId,
        string? EvidenceFilePath,
        string? EvidenceFileType,
        DateTime? EvidenceUploadedAt);
}
