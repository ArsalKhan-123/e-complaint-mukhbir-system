using System.Security.Claims;
using EComplaint.Api.Models;
using EComplaint.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/Notification")]
public sealed class NotificationController : ControllerBase
{
    private readonly NotificationService _notificationService;
    private readonly UserAccountService _accountService;
    private readonly ILogger<NotificationController> _logger;

    public NotificationController(
        NotificationService notificationService,
        UserAccountService accountService,
        ILogger<NotificationController> logger)
    {
        _notificationService = notificationService;
        _accountService = accountService;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> GetMyNotifications(CancellationToken cancellationToken)
    {
        var (user, error) = await ResolveUserAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            return Ok(await _notificationService.GetAllNotificationsAsync(user!.UserId, cancellationToken));
        }
        catch (SqlException ex)
        {
            return DatabaseProblem(ex);
        }
    }

    [HttpGet("unread")]
    public async Task<IActionResult> GetMyUnreadNotifications(CancellationToken cancellationToken)
    {
        var (user, error) = await ResolveUserAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            return Ok(await _notificationService.GetUnreadNotificationsAsync(user!.UserId, cancellationToken));
        }
        catch (SqlException ex)
        {
            return DatabaseProblem(ex);
        }
    }

    [HttpPut("{id:int}/read")]
    public async Task<IActionResult> MarkAsRead(int id, CancellationToken cancellationToken)
    {
        if (id <= 0)
        {
            return Problem(
                title: "Invalid notification",
                detail: "Invalid notification ID.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        var (user, error) = await ResolveUserAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            var result = await _notificationService.MarkAsReadAsync(user!.UserId, id, cancellationToken);
            if (!result)
            {
                return Problem(
                    title: "Notification not found",
                    detail: "Notification not found.",
                    statusCode: StatusCodes.Status404NotFound);
            }

            return Ok("Notification marked as read.");
        }
        catch (SqlException ex)
        {
            return DatabaseProblem(ex);
        }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteNotification(int id, CancellationToken cancellationToken)
    {
        if (id <= 0)
        {
            return Problem(
                title: "Invalid notification",
                detail: "Invalid notification ID.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        var (user, error) = await ResolveUserAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        try
        {
            var result = await _notificationService.DeleteNotificationAsync(user!.UserId, id, cancellationToken);
            if (!result)
            {
                return Problem(
                    title: "Notification not found",
                    detail: "Notification not found.",
                    statusCode: StatusCodes.Status404NotFound);
            }

            return Ok("Notification deleted successfully.");
        }
        catch (SqlException ex)
        {
            return DatabaseProblem(ex);
        }
    }

    private async Task<(User? User, IActionResult? Error)> ResolveUserAsync(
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
            var resolved = await _accountService.ResolveOrProvisionCurrentUserAsync(
                clerkUserId,
                User,
                cancellationToken);
            if (resolved is null)
            {
                return (null, Problem(
                    title: "Forbidden",
                    detail: "No active user profile exists for this account.",
                    statusCode: StatusCodes.Status403Forbidden));
            }

            return (resolved, null);
        }
        catch (SqlException ex)
        {
            return (null, DatabaseProblem(ex));
        }
    }

    private ObjectResult DatabaseProblem(SqlException ex)
    {
        _logger.LogError(ex, "Database error in NotificationController.");
        return Problem(
            title: "Database query failed",
            detail: "Notifications could not be loaded or updated.",
            statusCode: StatusCodes.Status500InternalServerError);
    }
}
