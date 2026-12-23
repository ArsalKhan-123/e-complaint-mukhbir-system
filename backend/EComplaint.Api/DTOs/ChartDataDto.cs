namespace EComplaint.Api.DTOs;

/// <summary>
/// Named numeric data series inside a <see cref="ChartDataDto"/>.
/// </summary>
public sealed record ChartSeriesDto(
    string Name,
    IReadOnlyList<decimal> Values);

/// <summary>
/// Read-only chart dataset for frontend analytics visualizations.
/// </summary>
public sealed record ChartDataDto(
    string ChartKey,
    string Title,
    string ChartType,
    IReadOnlyList<string> Labels,
    IReadOnlyList<ChartSeriesDto> Series);
