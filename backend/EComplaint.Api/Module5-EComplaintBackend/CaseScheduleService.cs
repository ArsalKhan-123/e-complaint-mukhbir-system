
using System.Collections.Generic;
using EComplaintBackend.Models;

namespace EComplaintBackend.Services
{
    public class CaseScheduleService
    {
        private List<CaseSchedule> schedules =
            new List<CaseSchedule>();

        private List<int> completedCases =
            new List<int>();

        public bool AddSchedule(CaseSchedule schedule)
        {
            if (schedule == null ||
                schedule.ScheduleId <= 0 ||
                schedule.FIRId <= 0 ||
                schedule.ScheduleDateTime == DateTime.MinValue)
            {
                return false;
            }

            foreach (CaseSchedule item in schedules)
            {
                if (item.ScheduleId == schedule.ScheduleId)
                    return false;
            }

            if (completedCases.Contains(schedule.FIRId))
                return false;

            schedules.Add(schedule);
            return true;
        }

        public List<CaseSchedule> GetAllSchedules()
        {
            return new List<CaseSchedule>(schedules);
        }

        public bool MarkScheduleCompleted(int scheduleId)
        {
            if (scheduleId <= 0)
                return false;

            foreach (CaseSchedule item in schedules)
            {
                if (item.ScheduleId == scheduleId)
                {
                    item.Status = "Completed";
                    return true;
                }
            }

            return false;
        }

        public bool MarkCaseCompleted(int firId)
        {
            if (firId <= 0 || completedCases.Contains(firId))
                return false;

            completedCases.Add(firId);

            foreach (CaseSchedule item in schedules)
            {
                if (item.FIRId == firId)
                    item.Status = "Completed";
            }

            return true;
        }

        public bool IsScheduleOrCaseCompleted(int scheduleId)
        {
            foreach (CaseSchedule item in schedules)
            {
                if (item.ScheduleId == scheduleId)
                {
                    return item.Status == "Completed" ||
                           completedCases.Contains(item.FIRId);
                }
            }

            return true;
        }
    }
}
