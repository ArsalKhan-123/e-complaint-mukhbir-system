using System.Security.Claims;
using EComplaint.Api.Models;
using EComplaint.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/mukhbir")]
public sealed class MukhbirFirController : ControllerBase
{
    private readonly MukhbirFirService _mukhbirService;
    private readonly UserAccountService _accountService;
    private readonly ILogger<MukhbirFirController> _logger;

    public MukhbirFirController(
        MukhbirFirService mukhbirService,
        UserAccountService accountService,
        ILogger<MukhbirFirController> logger)
    {
        _mukhbirService = mukhbirService;
        _accountService = accountService;
        _logger = logger;
    }

    /// <summary>
    /// Lists active Mukhbirs for operational reference. Identity for actions always comes from the token.
    /// </summary>
    [HttpGet("list")]
    public async Task<IActionResult> GetAllMukhbirs()
    {
        var mukhbirs = await _mukhbirService.GetAllMukhbirsAsync();
        return Ok(mukhbirs);
    }

    /// <summary>
    /// Returns the authenticated Mukhbir's own alert queue and decision history.
    /// </summary>
    [HttpGet("notifications")]
    public async Task<IActionResult> GetMyNotifications(CancellationToken cancellationToken)
    {
        var (user, error) = await ResolveMukhbirAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        return Ok(await _mukhbirService.GetPendingNotificationsAsync(user!.UserId));
    }

    /// <summary>
    /// Legacy route retained for compatibility; the route id must match the authenticated Mukhbir.
    /// </summary>
    [HttpGet("notifications/{mukhbirUserId:int}")]
    public async Task<IActionResult> GetPendingNotifications(int mukhbirUserId, CancellationToken cancellationToken)
    {
        var (user, error) = await ResolveMukhbirAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        if (mukhbirUserId != user!.UserId)
        {
            return Problem(
                title: "Forbidden",
                detail: "Mukhbirs can only view their own notifications.",
                statusCode: StatusCodes.Status403Forbidden);
        }

        return Ok(await _mukhbirService.GetPendingNotificationsAsync(user.UserId));
    }

    /// <summary>
    /// Records the authenticated Mukhbir's verification decision and, for Verified decisions, generates an FIR.
    /// </summary>
    [HttpPost("verify")]
    public async Task<IActionResult> VerifyAndGenerateFir(
        [FromBody] VerifyRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null)
        {
            return BadRequest(new { success = false, message = "Invalid request payload." });
        }

        var (user, error) = await ResolveMukhbirAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        var result = await _mukhbirService.VerifyAndGenerateFirAsync(
            request.NotificationId,
            user!.UserId,
            request.ResponseStatus,
            request.Remarks);

        if (!result.Success)
        {
            return BadRequest(new { success = false, message = result.Message });
        }

        return Ok(new
        {
            success = true,
            message = result.Message,
            fir = result.Fir
        });
    }

    /// <summary>
    /// Tamper-lock diagnostic. Restricted to operational roles.
    /// </summary>
    [HttpPost("test-tamper-lock/{complaintId:int}")]
    public async Task<IActionResult> TestTamperLock(int complaintId, CancellationToken cancellationToken)
    {
        var (user, error) = await ResolveAuthenticatedAsync(cancellationToken);
        if (error is not null)
        {
            return error;
        }

        if (user is not Mukhbir and not PoliceOfficer)
        {
            return Problem(
                title: "Forbidden",
                detail: "Only Mukhbir and PoliceOfficer accounts may run the tamper-lock diagnostic.",
                statusCode: StatusCodes.Status403Forbidden);
        }

        var result = await _mukhbirService.TestTamperLockAsync(complaintId);
        return Ok(new
        {
            blockedByTrigger = result.BlockedByTrigger,
            message = result.Message
        });
    }

    private async Task<(User? User, IActionResult? Error)> ResolveMukhbirAsync(
        CancellationToken cancellationToken)
    {
        var (user, error) = await ResolveAuthenticatedAsync(cancellationToken);
        if (error is not null)
        {
            return (null, error);
        }

        if (user is not Mukhbir)
        {
            return (null, Problem(
                title: "Forbidden",
                detail: "Only Mukhbir accounts can access verification operations.",
                statusCode: StatusCodes.Status403Forbidden));
        }

        return (user, null);
    }

    private async Task<(User? User, IActionResult? Error)> ResolveAuthenticatedAsync(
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
            _logger.LogError(ex, "Database error resolving authenticated Mukhbir.");
            return (null, Problem(
                title: "Database query failed",
                detail: "The user profile could not be resolved.",
                statusCode: StatusCodes.Status500InternalServerError));
        }
    }
}

public sealed class VerifyRequest
{
    public int NotificationId { get; set; }
    /// <summary>Optional legacy field; ignored in favour of the authenticated Mukhbir identity.</summary>
    public int? MukhbirUserId { get; set; }
    public string ResponseStatus { get; set; } = string.Empty;
    public string? Remarks { get; set; }
}
