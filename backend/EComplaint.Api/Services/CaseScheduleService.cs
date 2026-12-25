
using System;
using System.Collections.Generic;
using System.Data;
using EComplaintBackend.Data;
using EComplaintBackend.Models;
using Microsoft.Data.SqlClient;

namespace EComplaintBackend.Services
{
    public class CaseScheduleService
    {
        private readonly DatabaseConnection _databaseConnection;

        public CaseScheduleService(DatabaseConnection databaseConnection)
        {
            _databaseConnection = databaseConnection;
        }

        public bool AddSchedule(CaseSchedule schedule)
        {
            if (schedule == null ||
                schedule.FIRId <= 0 ||
                schedule.AssignedOfficerId <= 0 ||
                schedule.ScheduleDateTime == DateTime.MinValue ||
                string.IsNullOrWhiteSpace(schedule.Type))
            {
                return false;
            }

            using SqlConnection connection =
                _databaseConnection.GetConnection();

            string query = @"
                INSERT INTO dbo.CaseSchedules
                (
                    FirId,
                    AssignedOfficerId,
                    ScheduledDateTime,
                    Type
                )
                OUTPUT INSERTED.ScheduleId
                VALUES
                (
                    @FirId,
                    @AssignedOfficerId,
                    @ScheduledDateTime,
                    @Type
                );";

            using SqlCommand command = new SqlCommand(query, connection);

            command.Parameters.Add("@FirId", SqlDbType.Int)
                .Value = schedule.FIRId;

            command.Parameters.Add("@AssignedOfficerId", SqlDbType.Int)
                .Value = schedule.AssignedOfficerId;

            command.Parameters.Add("@ScheduledDateTime", SqlDbType.DateTime2)
                .Value = schedule.ScheduleDateTime;

            command.Parameters.Add("@Type", SqlDbType.NVarChar, 80)
                .Value = schedule.Type;

            connection.Open();

            object? result = command.ExecuteScalar();

            if (result == null)
                return false;

            schedule.ScheduleId = Convert.ToInt32(result);

            return true;
        }

        public List<CaseSchedule> GetAllSchedules()
        {
            List<CaseSchedule> schedules = new List<CaseSchedule>();

            using SqlConnection connection =
                _databaseConnection.GetConnection();

            string query = @"
                SELECT ScheduleId, FirId, AssignedOfficerId,
                       ScheduledDateTime, Type, CaseStatus
                FROM dbo.CaseSchedules
                ORDER BY ScheduleId;";

            using SqlCommand command = new SqlCommand(query, connection);

            connection.Open();

            using SqlDataReader reader = command.ExecuteReader();

            while (reader.Read())
            {
                schedules.Add(new CaseSchedule
                {
                    ScheduleId = reader.GetInt32(
                        reader.GetOrdinal("ScheduleId")),

                    FIRId = reader.GetInt32(
                        reader.GetOrdinal("FirId")),

                    AssignedOfficerId = reader.GetInt32(
                        reader.GetOrdinal("AssignedOfficerId")),

                    ScheduleDateTime = reader.GetDateTime(
                        reader.GetOrdinal("ScheduledDateTime")),

                    Type = reader.GetString(
                        reader.GetOrdinal("Type")),

                    Status = reader.GetString(
                        reader.GetOrdinal("CaseStatus"))
                });
            }

            return schedules;
        }

        public bool MarkScheduleCompleted(int scheduleId)
        {
            if (scheduleId <= 0)
                return false;

            using SqlConnection connection =
                _databaseConnection.GetConnection();

            string query = @"
                UPDATE dbo.CaseSchedules
                SET CaseStatus = N'Completed'
                WHERE ScheduleId = @ScheduleId
                  AND CaseStatus = N'Pending';";

            using SqlCommand command = new SqlCommand(query, connection);

            command.Parameters.Add("@ScheduleId", SqlDbType.Int)
                .Value = scheduleId;

            connection.Open();

            return command.ExecuteNonQuery() > 0;
        }

        public bool MarkCaseCompleted(int firId)
        {
            if (firId <= 0)
                return false;

            using SqlConnection connection =
                _databaseConnection.GetConnection();

            string query = @"
                UPDATE dbo.CaseSchedules
                SET CaseStatus = N'Completed'
                WHERE FirId = @FirId
                  AND CaseStatus = N'Pending';";

            using SqlCommand command = new SqlCommand(query, connection);

            command.Parameters.Add("@FirId", SqlDbType.Int)
                .Value = firId;

            connection.Open();

            return command.ExecuteNonQuery() > 0;
        }

        public bool IsScheduleOrCaseCompleted(int scheduleId)
        {
            if (scheduleId <= 0)
                return true;

            using SqlConnection connection =
                _databaseConnection.GetConnection();

            string query = @"
                SELECT COUNT(*)
                FROM dbo.CaseSchedules
                WHERE ScheduleId = @ScheduleId
                  AND CaseStatus = N'Pending';";

            using SqlCommand command = new SqlCommand(query, connection);

            command.Parameters.Add("@ScheduleId", SqlDbType.Int)
                .Value = scheduleId;

            connection.Open();

            int pendingCount = Convert.ToInt32(
                command.ExecuteScalar());

            return pendingCount == 0;
        }
    }
}
