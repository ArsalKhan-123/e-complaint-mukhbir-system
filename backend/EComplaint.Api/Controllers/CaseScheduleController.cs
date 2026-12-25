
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

        public CaseScheduleController(
            CaseScheduleService scheduleService)
        {
            _scheduleService = scheduleService;
        }

        [HttpPost]
        public IActionResult AddSchedule(CaseSchedule schedule)
        {
            if (schedule == null ||
                schedule.FIRId <= 0 ||
                schedule.AssignedOfficerId <= 0 ||
                schedule.ScheduleDateTime == DateTime.MinValue ||
                string.IsNullOrWhiteSpace(schedule.Type))
            {
                return BadRequest("Invalid schedule information.");
            }

            bool result = _scheduleService.AddSchedule(schedule);

            if (!result)
                return BadRequest("Schedule could not be added.");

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
            if (id <= 0)
                return BadRequest("Invalid Schedule ID.");

            bool result = _scheduleService.MarkScheduleCompleted(id);

            if (!result)
                return NotFound("Pending schedule not found.");

            return Ok(
                "Schedule and its active reminders marked as completed.");
        }

        [HttpPut("case/{firId}/complete")]
        public IActionResult CompleteCase(int firId)
        {
            if (firId <= 0)
                return BadRequest("Invalid FIR ID.");

            bool result = _scheduleService.MarkCaseCompleted(firId);

            if (!result)
                return NotFound("No pending schedules found for this case.");

            return Ok(
                "Case schedules and their active reminders marked as completed.");
        }
    }
}
