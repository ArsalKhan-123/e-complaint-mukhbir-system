using System.Security.Claims;
using EComplaint.Api.Models;
using EComplaint.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/CaseSchedule")]
public sealed class CaseScheduleController : ControllerBase
{
    private readonly CaseScheduleService _scheduleService;
    private readonly UserAccountService _accountService;
    private readonly ILogger<CaseScheduleController> _logger;

    public CaseScheduleController(
        CaseScheduleService scheduleService,
        UserAccountService accountService,
        ILogger<CaseScheduleController> logger)
    {
        _scheduleService = scheduleService;
        _accountService = accountService;
        _logger = logger;
    }

    [HttpPost]
    public async Task<IActionResult> AddSchedule(
        [FromBody] CreateScheduleRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null ||
            request.FirId <= 0 ||
            request.ScheduleDateTime == DateTime.MinValue ||
            string.IsNullOrWhiteSpace(request.Type))
        {
            return Problem(
                title: "Invalid schedule",
                detail: "FIR, schedule date/time, and schedule type are required.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        var (officer, error) = await ResolveOfficerAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        if (request.AssignedOfficerId is > 0 && request.AssignedOfficerId != officer!.OfficerId)
        {
            return Problem(
                title: "Forbidden",
                detail: "Schedules can only be assigned to the authenticated officer.",
                statusCode: StatusCodes.Status403Forbidden);
        }

        try
        {
            var result = await _scheduleService.AddScheduleForOfficerAsync(
                officer!.UserId,
                request.FirId,
                request.ScheduleDateTime,
                request.Type,
                cancellationToken);

            if (!result)
            {
                return Problem(
                    title: "Schedule could not be added",
                    detail: "The FIR was not found, does not belong to your station area, or your officer profile is inactive.",
                    statusCode: StatusCodes.Status400BadRequest);
            }

            return Ok("Schedule added successfully.");
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while adding case schedule.");
            return Problem(
                title: "Schedule could not be added",
                detail: "The database rejected the schedule.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetMySchedules(CancellationToken cancellationToken)
    {
        var (officer, error) = await ResolveOfficerAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            var schedules = await _scheduleService.GetSchedulesForOfficerAsync(officer!.UserId, cancellationToken);
            return Ok(schedules);
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while loading case schedules.");
            return Problem(
                title: "Database query failed",
                detail: "Schedules could not be loaded.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    [HttpPut("{id:int}/complete")]
    public async Task<IActionResult> CompleteSchedule(int id, CancellationToken cancellationToken)
    {
        if (id <= 0)
        {
            return Problem(
                title: "Invalid schedule",
                detail: "Invalid Schedule ID.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        var (officer, error) = await ResolveOfficerAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            var result = await _scheduleService.MarkScheduleCompletedAsync(id, officer!.UserId, cancellationToken);
            if (!result)
            {
                return Problem(
                    title: "Schedule not found",
                    detail: "No pending schedule with that ID is assigned to you.",
                    statusCode: StatusCodes.Status404NotFound);
            }

            return Ok("Schedule and its active reminders marked as completed.");
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while completing schedule.");
            return Problem(
                title: "Schedule could not be completed",
                detail: "The database rejected the update.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    [HttpPut("case/{firId:int}/complete")]
    public async Task<IActionResult> CompleteCase(int firId, CancellationToken cancellationToken)
    {
        if (firId <= 0)
        {
            return Problem(
                title: "Invalid case",
                detail: "Invalid FIR ID.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        var (officer, error) = await ResolveOfficerAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            var result = await _scheduleService.MarkCaseCompletedAsync(firId, officer!.UserId, cancellationToken);
            if (!result)
            {
                return Problem(
                    title: "Case not found",
                    detail: "No pending schedules for this case are assigned to you.",
                    statusCode: StatusCodes.Status404NotFound);
            }

            return Ok("Case schedules and their active reminders marked as completed.");
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while completing case schedules.");
            return Problem(
                title: "Case could not be completed",
                detail: "The database rejected the update.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    private async Task<(PoliceOfficer? Officer, IActionResult? Error)> ResolveOfficerAsync(
        CancellationToken cancellationToken)
    {
        var clerkUserId = User.FindFirst("sub")?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrWhiteSpace(clerkUserId))
        {
            return (null, Problem(
                title: "Unauthorized",
                detail: "Authenticated token is missing the Clerk user subject claim.",
                statusCode: StatusCodes.Status401Unauthorized));
        }

        try
        {
            var user = await _accountService.ResolveOrProvisionCurrentUserAsync(
                clerkUserId,
                User,
                cancellationToken);
            if (user is not PoliceOfficer officer)
            {
                return (null, Problem(
                    title: "Forbidden",
                    detail: "Only PoliceOfficer accounts can manage case schedules.",
                    statusCode: StatusCodes.Status403Forbidden));
            }

            return (officer, null);
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error resolving PoliceOfficer.");
            return (null, Problem(
                title: "Database query failed",
                detail: "The officer profile could not be resolved.",
                statusCode: StatusCodes.Status500InternalServerError));
        }
    }
}

public sealed class CreateScheduleRequest
{
    public int FirId { get; set; }
    /// <summary>Optional legacy field; when supplied it must equal the authenticated officer's OfficerId.</summary>
    public int? AssignedOfficerId { get; set; }
    public DateTime ScheduleDateTime { get; set; }
    public string Type { get; set; } = string.Empty;
}
