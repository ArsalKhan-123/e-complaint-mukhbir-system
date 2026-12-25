
using System;

namespace EComplaintBackend.Models
{
    public class CaseSchedule
    {
        public int ScheduleId { get; set; }

        public int FIRId { get; set; }

        public int AssignedOfficerId { get; set; }

        public DateTime ScheduleDateTime { get; set; }

        public string Type { get; set; }

        public string Status { get; set; }

        public CaseSchedule()
        {
            Type = string.Empty;
            Status = "Pending";
        }

        public CaseSchedule(
            int scheduleId,
            int firId,
            DateTime scheduleDateTime)
        {
            ScheduleId = scheduleId;
            FIRId = firId;
            ScheduleDateTime = scheduleDateTime;
            Type = string.Empty;
            Status = "Pending";
        }
    }
}
