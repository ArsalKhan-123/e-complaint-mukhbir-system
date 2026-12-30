namespace EComplaint.Api.DTOs;

/// <summary>
/// Read-only evidence attachment summary linked to a complaint.
/// Demonstrates <b>Encapsulation</b> via immutable record properties.
/// </summary>
public sealed record EvidenceItemDto(
    int EvidenceId,
    string FilePath,
    string? FileType,
    DateTime UploadedAt);

/// <summary>
/// Read-only chronological event on a complaint's audit timeline.
/// </summary>
public sealed record TimelineEventDto(
    DateTime Timestamp,
    string EventType,
    string Title,
    string Description,
    string? ActorName,
    string? ActorRole,
    string StatusBadge,
    int? RelatedId,
    string? FilePath);

/// <summary>
/// Read-only full complaint timeline payload returned by the timeline endpoint.
/// </summary>
public sealed record ComplaintTimelineDto(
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
    string? ChatSummary,
    string ComplaintStatus,
    string DerivedLifecycleStatus,
    DateTime ComplaintCreatedAt,
    int? FirId,
    string? FirNumber,
    DateTime? FirRegisteredAt,
    string? AssignedOfficerName,
    string? AssignedOfficerBadge,
    IReadOnlyList<EvidenceItemDto> Evidence,
    IReadOnlyList<TimelineEventDto> Events);
