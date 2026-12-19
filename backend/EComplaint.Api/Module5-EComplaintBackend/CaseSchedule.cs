
namespace EComplaintBackend.Models
{
    public class CaseSchedule
    {
        public int ScheduleId { get; set; }

        public int FIRId { get; set; }

        public DateTime ScheduleDateTime { get; set; }

        public string Status { get; set; }

        public CaseSchedule()
        {
            Status = "Pending";
        }

        public CaseSchedule(int scheduleId, int firId, DateTime scheduleDateTime)
        {
            ScheduleId = scheduleId;
            FIRId = firId;
            ScheduleDateTime = scheduleDateTime;
            Status = "Pending";
        }
    }
}
