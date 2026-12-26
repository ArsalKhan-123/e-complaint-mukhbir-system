using System.Security.Claims;
using EComplaint.Api.DTOs;
using EComplaint.Api.Models;
using EComplaint.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace EComplaint.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/complaints")]
public sealed class ComplaintsController : ControllerBase
{
    private readonly UserAccountService _accountService;
    private readonly ComplaintService _complaintService;
    private readonly ILogger<ComplaintsController> _logger;

    public ComplaintsController(
        UserAccountService accountService,
        ComplaintService complaintService,
        ILogger<ComplaintsController> logger)
    {
        _accountService = accountService;
        _complaintService = complaintService;
        _logger = logger;
    }

    /// <summary>
    /// Files a new complaint for the authenticated Complainant and routes it to an area Mukhbir.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(ComplaintCreatedDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateComplaint(
        [FromBody] CreateComplaintRequest request,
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

            if (currentUser is not Complainant)
            {
                return Problem(
                    title: "Forbidden",
                    detail: "Only Complainant accounts can file complaints.",
                    statusCode: StatusCodes.Status403Forbidden);
            }

            var created = await _complaintService.CreateComplaintAsync(
                currentUser.UserId,
                request,
                cancellationToken);
            return StatusCode(StatusCodes.Status201Created, created);
        }
        catch (ArgumentException ex)
        {
            return Problem(
                title: "Invalid complaint details",
                detail: ex.Message,
                statusCode: StatusCodes.Status400BadRequest);
        }
        catch (SqlException ex)
        {
            _logger.LogError(ex, "Database error while filing complaint.");
            return Problem(
                title: "Complaint could not be filed",
                detail: "The complaint could not be stored in the database.",
                statusCode: StatusCodes.Status500InternalServerError);
        }
    }
}
