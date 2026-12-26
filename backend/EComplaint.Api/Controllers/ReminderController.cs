using System.Security.Claims;
using EComplaint.Api.Models;
using EComplaint.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/Reminder")]
public sealed class ReminderController : ControllerBase
{
    private readonly ReminderService _reminderService;
    private readonly UserAccountService _accountService;
    private readonly ILogger<ReminderController> _logger;

    public ReminderController(
        ReminderService reminderService,
        UserAccountService accountService,
        ILogger<ReminderController> logger)
    {
        _reminderService = reminderService;
        _accountService = accountService;
        _logger = logger;
    }

    [HttpPost]
    public async Task<IActionResult> AddReminder(
        [FromBody] CreateReminderRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null ||
            request.ScheduleId <= 0 ||
            request.NextReminderAt == DateTime.MinValue)
        {
            return Problem(
                title: "Invalid reminder",
                detail: "Schedule ID and next reminder time are required.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        var (officer, error) = await ResolveOfficerAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            var reminder = new ReminderItem
            {
                // Identity always comes from the verified token, never from the request body.
                UserId = officer!.UserId,
                ScheduleId = request.ScheduleId,
                NextReminderAt = request.NextReminderAt.Kind == DateTimeKind.Unspecified
                    ? request.NextReminderAt
                    : request.NextReminderAt.ToUniversalTime()
            };

            var result = await _reminderService.AddReminderAsync(reminder, cancellationToken);
            if (!result)
            {
                return Problem(
                    title: "Reminder could not be added",
                    detail: "The schedule does not exist, is not pending, or is not assigned to you.",
                    statusCode: StatusCodes.Status400BadRequest);
            }

            return Ok("Reminder added successfully.");
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while adding reminder.");
            return Problem(
                title: "Reminder could not be added",
                detail: "The database rejected the reminder.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetMyReminders(CancellationToken cancellationToken)
    {
        var (officer, error) = await ResolveOfficerAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            return Ok(await _reminderService.GetAllRemindersAsync(officer!.UserId, cancellationToken));
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while loading reminders.");
            return Problem(
                title: "Database query failed",
                detail: "Reminders could not be loaded.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    [HttpGet("active")]
    public async Task<IActionResult> GetMyActiveReminders(CancellationToken cancellationToken)
    {
        var (officer, error) = await ResolveOfficerAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            return Ok(await _reminderService.GetActiveRemindersAsync(officer!.UserId, cancellationToken));
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while loading active reminders.");
            return Problem(
                title: "Database query failed",
                detail: "Active reminders could not be loaded.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    [HttpGet("active/{userId:int}")]
    public async Task<IActionResult> GetActiveRemindersByUser(int userId, CancellationToken cancellationToken)
    {
        if (userId <= 0)
        {
            return Problem(
                title: "Invalid user",
                detail: "Invalid User ID.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        var (officer, error) = await ResolveOfficerAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        if (userId != officer!.UserId)
        {
            return Problem(
                title: "Forbidden",
                detail: "Officers can only view their own active reminders.",
                statusCode: StatusCodes.Status403Forbidden);
        }

        try
        {
            return Ok(await _reminderService.GetActiveRemindersForUserAsync(officer.UserId, cancellationToken));
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while loading active reminders for user.");
            return Problem(
                title: "Database query failed",
                detail: "Active reminders could not be loaded.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    [HttpPut("{id:int}/complete")]
    public async Task<IActionResult> CompleteReminder(int id, CancellationToken cancellationToken)
    {
        if (id <= 0)
        {
            return Problem(
                title: "Invalid reminder",
                detail: "Invalid Reminder ID.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        var (officer, error) = await ResolveOfficerAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            var result = await _reminderService.CompleteReminderAsync(id, officer!.UserId, cancellationToken);
            if (!result)
            {
                return Problem(
                    title: "Reminder not found",
                    detail: "No active reminder with that ID belongs to your schedules.",
                    statusCode: StatusCodes.Status404NotFound);
            }

            return Ok("Reminder marked as completed.");
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while completing reminder.");
            return Problem(
                title: "Reminder could not be completed",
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
                    detail: "Only PoliceOfficer accounts can manage reminders.",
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

public sealed class CreateReminderRequest
{
    /// <summary>Optional legacy field; ignored in favour of the authenticated officer identity.</summary>
    public int? UserId { get; set; }
    public int ScheduleId { get; set; }
    public DateTime NextReminderAt { get; set; }
}
