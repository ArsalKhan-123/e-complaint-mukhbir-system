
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
            bool result = _reminderService.AddReminder(reminder);

            if (!result)
            {
                return BadRequest("Reminder could not be added.");
            }

            return Ok("Reminder added successfully.");
        }

        [HttpGet]
        public IActionResult GetAllReminders()
        {
            return Ok(_reminderService.GetAllReminders());
        }

        [HttpPut("{id}/complete")]
        public IActionResult CompleteReminder(int id)
        {
            bool result = _reminderService.CompleteReminder(id);

            if (!result)
            {
                return NotFound("Reminder not found.");
            }

            return Ok("Reminder marked as completed.");
        }
    }
}
