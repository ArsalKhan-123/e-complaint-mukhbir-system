using System.Security.Claims;
using EComplaint.Api.DTOs;
using EComplaint.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public sealed class AccountController : ControllerBase
{
    private readonly UserAccountService _accountService;
    private readonly ILogger<AccountController> _logger;

    public AccountController(
        UserAccountService accountService,
        ILogger<AccountController> logger)
    {
        _accountService = accountService;
        _logger = logger;
    }

    /// <summary>
    /// Returns the authenticated user's persisted profile, provisioning a Complainant row on first sign-in.
    /// </summary>
    [HttpGet("me")]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public Task<IActionResult> GetMe(CancellationToken cancellationToken) =>
        SyncAsync(cancellationToken);

    /// <summary>
    /// Explicitly syncs the authenticated Clerk account into dbo.Users and returns its role profile.
    /// </summary>
    [HttpPost("me/sync")]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public Task<IActionResult> SyncMe(CancellationToken cancellationToken) =>
        SyncAsync(cancellationToken);

    private async Task<IActionResult> SyncAsync(CancellationToken cancellationToken)
    {
        var clerkUserId = User.FindFirst("sub")?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrWhiteSpace(clerkUserId))
        {
            return Problem(
                title: "Unauthorized",
                detail: "Authenticated token is missing the Clerk user subject claim.",
                statusCode: StatusCodes.Status401Unauthorized);
        }

        try
        {
            var profile = await _accountService.SyncCurrentUserAsync(clerkUserId, User, cancellationToken);
            if (profile is null)
            {
                return Problem(
                    title: "Forbidden",
                    detail: "This Clerk account is linked to an inactive user profile.",
                    statusCode: StatusCodes.Status403Forbidden);
            }

            return Ok(profile);
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while syncing Clerk profile.");
            return Problem(
                title: "Profile sync failed",
                detail: "The user profile could not be synchronised with the database.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    /// <summary>
    /// Updates the authenticated user's profile details (and area for complainants).
    /// </summary>
    [HttpPut("me")]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateMe(
        [FromBody] UpdateProfileRequest request,
        CancellationToken cancellationToken)
    {
        var clerkUserId = User.FindFirst("sub")?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrWhiteSpace(clerkUserId))
        {
            return Problem(
                title: "Unauthorized",
                detail: "Authenticated token is missing the Clerk user subject claim.",
                statusCode: StatusCodes.Status401Unauthorized);
        }

        try
        {
            var currentUser = await _accountService.ResolveOrProvisionCurrentUserAsync(
                clerkUserId,
                User,
                cancellationToken);
            if (currentUser is null)
            {
                return Problem(
                    title: "Forbidden",
                    detail: "No active profile exists for this account.",
                    statusCode: StatusCodes.Status403Forbidden);
            }

            var updated = await _accountService.UpdateProfileAsync(currentUser, request, cancellationToken);
            if (updated is null)
            {
                return Problem(
                    title: "Not found",
                    detail: "The user profile no longer exists.",
                    statusCode: StatusCodes.Status404NotFound);
            }

            return Ok(updated);
        }
        catch (ArgumentException ex)
        {
            return Problem(
                title: "Invalid profile details",
                detail: ex.Message,
                statusCode: StatusCodes.Status400BadRequest);
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while updating profile.");
            return Problem(
                title: "Profile update failed",
                detail: "The profile could not be saved.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    [HttpGet("areas")]
    [ProducesResponseType(typeof(IReadOnlyList<AreaLookupDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAreas(CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _accountService.GetAreasAsync(cancellationToken));
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error loading areas.");
            return Problem(
                title: "Database query failed",
                detail: "Areas could not be loaded.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }

    [HttpGet("categories")]
    [ProducesResponseType(typeof(IReadOnlyList<CategoryLookupDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCategories(CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _accountService.GetCategoriesAsync(cancellationToken));
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error loading crime categories.");
            return Problem(
                title: "Database query failed",
                detail: "Crime categories could not be loaded.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }
}
