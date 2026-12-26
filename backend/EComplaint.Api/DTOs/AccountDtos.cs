namespace EComplaint.Api.DTOs;

public sealed record UserProfileDto(
    int UserId,
    string ClerkUserId,
    string FullName,
    string? Cnic,
    string? Phone,
    string Email,
    string Role,
    bool IsActive,
    DateTime CreatedAt,
    int? AreaId,
    string? AreaName,
    string? StationName,
    string? StationAddress,
    int? OfficerId,
    string? BadgeNumber,
    string? Rank);

public sealed record UpdateProfileRequest(
    string? Cnic,
    string? Phone,
    int? AreaId);

public sealed record AreaLookupDto(
    int AreaId,
    string AreaName,
    string StationName,
    string StationAddress);

public sealed record CategoryLookupDto(
    int CategoryId,
    string CategoryName,
    string SeverityLevel);

public sealed record CreateComplaintRequest(
    int AreaId,
    int CategoryId,
    DateTime IncidentDateTime,
    string? Landmark,
    string? ChatSummary);

public sealed record ComplaintCreatedDto(
    int ComplaintId,
    string Status,
    int? NotificationId,
    int? AssignedMukhbirUserId,
    string? AssignedMukhbirName,
    string AreaName,
    string CategoryName,
    DateTime IncidentDateTime,
    DateTime CreatedAt);
