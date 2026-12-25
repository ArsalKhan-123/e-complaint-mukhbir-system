
using Microsoft.AspNetCore.Mvc;
using EComplaintBackend.Models;
using EComplaintBackend.Services;

namespace EComplaintBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReminderController : ControllerBase
    {
        private readonly ReminderService _reminderService;

        public ReminderController(ReminderService reminderService)
        {
            _reminderService = reminderService;
        }

        [HttpPost]
        public IActionResult AddReminder(ReminderItem reminder)
        {
            if (reminder == null ||
                reminder.UserId <= 0 ||
                reminder.ScheduleId <= 0 ||
                reminder.NextReminderAt == DateTime.MinValue)
            {
                return BadRequest("Invalid reminder data.");
            }

            bool result = _reminderService.AddReminder(reminder);

            if (!result)
            {
                return BadRequest(
                    "Reminder could not be added. Check user, schedule or duplicate reminder.");
            }

            return Ok("Reminder added successfully.");
        }

        [HttpGet]
        public IActionResult GetAllReminders()
        {
            return Ok(_reminderService.GetAllReminders());
        }

        [HttpGet("active")]
        public IActionResult GetActiveReminders()
        {
            return Ok(_reminderService.GetActiveReminders());
        }

        [HttpGet("active/{userId}")]
        public IActionResult GetActiveRemindersByUser(int userId)
        {
            if (userId <= 0)
                return BadRequest("Invalid User ID.");

            return Ok(_reminderService.GetActiveReminders(userId));
        }

        [HttpPut("{id}/complete")]
        public IActionResult CompleteReminder(int id)
        {
            if (id <= 0)
                return BadRequest("Invalid Reminder ID.");

            bool result = _reminderService.CompleteReminder(id);

            if (!result)
                return NotFound("Active reminder not found.");

            return Ok("Reminder marked as completed.");
        }
    }
}
