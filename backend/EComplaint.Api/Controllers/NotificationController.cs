
using Microsoft.AspNetCore.Mvc;
using EComplaintBackend.Services;

namespace EComplaintBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class NotificationController : ControllerBase
    {
        private readonly NotificationService _notificationService;

        public NotificationController(
            NotificationService notificationService)
        {
            _notificationService = notificationService;
        }

        [HttpGet]
        public IActionResult GetAllNotifications()
        {
            return Ok(_notificationService.GetAllNotifications());
        }

        [HttpGet("unread")]
        public IActionResult GetUnreadNotifications()
        {
            return Ok(_notificationService.GetUnreadNotifications());
        }

        [HttpPut("{id}/read")]
        public IActionResult MarkAsRead(int id)
        {
            if (id <= 0)
                return BadRequest("Invalid notification ID.");

            bool result =
                _notificationService.MarkAsRead(id);

            if (!result)
                return NotFound("Notification not found.");

            return Ok("Notification marked as read.");
        }

        [HttpDelete("{id}")]
        public IActionResult DeleteNotification(int id)
        {
            if (id <= 0)
                return BadRequest("Invalid notification ID.");

            bool result =
                _notificationService.DeleteNotification(id);

            if (!result)
                return NotFound("Notification not found.");

            return Ok("Notification deleted successfully.");
        }
    }
}
