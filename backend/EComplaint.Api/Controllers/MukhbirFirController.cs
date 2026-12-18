using Microsoft.AspNetCore.Mvc;
using EComplaint.Api.Services;

namespace EComplaint.Api.Controllers;

[ApiController]
[Route("api/mukhbir")]
public class MukhbirFirController : ControllerBase
{
    private readonly MukhbirFirService _mukhbirService;

    public MukhbirFirController(MukhbirFirService mukhbirService)
    {
        _mukhbirService = mukhbirService;
    }

    [HttpGet("list")]
    public async Task<IActionResult> GetAllMukhbirs()
    {
        var mukhbirs = await _mukhbirService.GetAllMukhbirsAsync();
        return Ok(mukhbirs);
    }

    [HttpGet("notifications/{mukhbirUserId:int}")]
    public async Task<IActionResult> GetPendingNotifications(int mukhbirUserId)
    {
        var notifications = await _mukhbirService.GetPendingNotificationsAsync(mukhbirUserId);
        return Ok(notifications);
    }

    [HttpPost("verify")]
    public async Task<IActionResult> VerifyAndGenerateFir([FromBody] VerifyRequest request)
    {
        if (request == null)
        {
            return BadRequest(new { success = false, message = "Invalid request payload." });
        }

        var result = await _mukhbirService.VerifyAndGenerateFirAsync(
            request.NotificationId,
            request.MukhbirUserId,
            request.ResponseStatus,
            request.Remarks
        );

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

    [HttpPost("test-tamper-lock/{complaintId:int}")]
    public async Task<IActionResult> TestTamperLock(int complaintId)
    {
        var result = await _mukhbirService.TestTamperLockAsync(complaintId);
        return Ok(new
        {
            blockedByTrigger = result.BlockedByTrigger,
            message = result.Message
        });
    }
}

public class VerifyRequest
{
    public int NotificationId { get; set; }
    public int MukhbirUserId { get; set; }
    public string ResponseStatus { get; set; } = string.Empty;
    public string? Remarks { get; set; }
}