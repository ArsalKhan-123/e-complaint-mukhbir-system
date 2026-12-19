
using Microsoft.AspNetCore.Mvc;
using EComplaintBackend.Models;
using EComplaintBackend.Services;

namespace EComplaintBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CaseScheduleController : ControllerBase
    {
        private readonly CaseScheduleService _scheduleService;
        private readonly ReminderService _reminderService;

        public CaseScheduleController(
            CaseScheduleService scheduleService,
            ReminderService reminderService)
        {
            _scheduleService = scheduleService;
            _reminderService = reminderService;
        }

        [HttpPost]
        public IActionResult AddSchedule(CaseSchedule schedule)
        {
            bool result = _scheduleService.AddSchedule(schedule);

            if (!result)
            {
                return BadRequest("Schedule could not be added.");
            }

            return Ok("Schedule added successfully.");
        }

        [HttpGet]
        public IActionResult GetAllSchedules()
        {
            return Ok(_scheduleService.GetAllSchedules());
        }

        [HttpPut("{id}/complete")]
        public IActionResult CompleteSchedule(int id)
        {
            bool result = _scheduleService.MarkScheduleCompleted(id);

            if (!result)
            {
                return NotFound("Schedule not found.");
            }

            _reminderService.StopCompletedCaseReminders();

            return Ok("Schedule and its reminders marked as completed.");
        }

        [HttpPut("case/{firId}/complete")]
        public IActionResult CompleteCase(int firId)
        {
            bool result = _scheduleService.MarkCaseCompleted(firId);

            if (!result)
            {
                return BadRequest("Case is already completed.");
            }

            _reminderService.StopCompletedCaseReminders();

            return Ok("Case, schedules and reminders marked as completed.");
        }
    }
}
