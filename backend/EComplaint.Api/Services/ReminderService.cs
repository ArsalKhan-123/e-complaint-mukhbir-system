
using System;
using System.Collections.Generic;
using System.Data;
using EComplaintBackend.Data;
using EComplaintBackend.Models;
using Microsoft.Data.SqlClient;

namespace EComplaintBackend.Services
{
    public class ReminderService
    {
        private readonly DatabaseConnection _databaseConnection;

        public ReminderService(DatabaseConnection databaseConnection)
        {
            _databaseConnection = databaseConnection;
        }

        public bool AddReminder(ReminderItem reminder)
        {
            if (reminder == null ||
                reminder.UserId <= 0 ||
                reminder.ScheduleId <= 0 ||
                reminder.NextReminderAt == DateTime.MinValue)
            {
                return false;
            }

            try
            {
                using SqlConnection connection =
                    _databaseConnection.GetConnection();

                string query = @"
                    SELECT COUNT(*)
                    FROM dbo.CaseSchedules S
                    INNER JOIN dbo.PoliceOfficers P
                        ON S.AssignedOfficerId = P.OfficerId
                    WHERE S.ScheduleId = @ScheduleId
                      AND P.UserId = @UserId
                      AND S.CaseStatus = N'Pending';";

                using SqlCommand checkCommand =
                    new SqlCommand(query, connection);

                checkCommand.Parameters.Add("@ScheduleId", SqlDbType.Int)
                    .Value = reminder.ScheduleId;

                checkCommand.Parameters.Add("@UserId", SqlDbType.Int)
                    .Value = reminder.UserId;

                connection.Open();

                int validSchedule = Convert.ToInt32(
                    checkCommand.ExecuteScalar());

                if (validSchedule == 0)
                    return false;

                using SqlCommand command =
                    new SqlCommand("dbo.AddCaseReminder", connection);

                command.CommandType = CommandType.StoredProcedure;

                command.Parameters.Add("@ScheduleId", SqlDbType.Int)
                    .Value = reminder.ScheduleId;

                command.Parameters.Add("@NextReminderAt", SqlDbType.DateTime2)
                    .Value = reminder.NextReminderAt;

                command.ExecuteNonQuery();

                return true;
            }
            catch (SqlException)
            {
                return false;
            }
        }

        public List<ReminderItem> GetAllReminders()
        {
            return GetReminders(false, null);
        }

        public List<ReminderItem> GetActiveReminders()
        {
            return GetReminders(true, null);
        }

        public List<ReminderItem> GetActiveReminders(int userId)
        {
            if (userId <= 0)
                return new List<ReminderItem>();

            return GetReminders(true, userId);
        }

        private List<ReminderItem> GetReminders(
            bool activeOnly,
            int? userId)
        {
            List<ReminderItem> reminders = new List<ReminderItem>();

            using SqlConnection connection =
                _databaseConnection.GetConnection();

            string query = @"
                SELECT R.ReminderId, R.ScheduleId,
                       R.NextReminderAt, R.Status,
                       P.UserId
                FROM dbo.CaseReminders R
                INNER JOIN dbo.CaseSchedules S
                    ON R.ScheduleId = S.ScheduleId
                INNER JOIN dbo.PoliceOfficers P
                    ON S.AssignedOfficerId = P.OfficerId
                WHERE (@ActiveOnly = 0 OR R.Status = N'Active')
                  AND (@UserId IS NULL OR P.UserId = @UserId)
                ORDER BY R.ReminderId;";

            using SqlCommand command = new SqlCommand(query, connection);

            command.Parameters.Add("@ActiveOnly", SqlDbType.Bit)
                .Value = activeOnly;

            command.Parameters.Add("@UserId", SqlDbType.Int)
                .Value = (object?)userId ?? DBNull.Value;

            connection.Open();

            using SqlDataReader reader = command.ExecuteReader();

            while (reader.Read())
            {
                reminders.Add(new ReminderItem
                {
                    ReminderId = reader.GetInt32(
                        reader.GetOrdinal("ReminderId")),

                    ScheduleId = reader.GetInt32(
                        reader.GetOrdinal("ScheduleId")),

                    UserId = reader.GetInt32(
                        reader.GetOrdinal("UserId")),

                    NextReminderAt = reader.GetDateTime(
                        reader.GetOrdinal("NextReminderAt")),

                    ReminderIntervalHours = 24,

                    Status = reader.GetString(
                        reader.GetOrdinal("Status"))
                });
            }

            return reminders;
        }

        public bool CompleteReminder(int reminderId)
        {
            if (reminderId <= 0)
                return false;

            try
            {
                using SqlConnection connection =
                    _databaseConnection.GetConnection();

                using SqlCommand command =
                    new SqlCommand("dbo.CompleteCaseReminder", connection);

                command.CommandType = CommandType.StoredProcedure;

                command.Parameters.Add("@ReminderId", SqlDbType.Int)
                    .Value = reminderId;

                connection.Open();
                command.ExecuteNonQuery();

                return true;
            }
            catch (SqlException)
            {
                return false;
            }
        }

        public void StopCompletedCaseReminders()
        {
            // SQL trigger handles this automatically.
        }

        public List<ReminderItem> ProcessDueReminders(
            DateTime currentTime,
            int batchSize = 100)
        {
            List<ReminderItem> dueReminders = new List<ReminderItem>();

            if (batchSize <= 0)
                return dueReminders;

            using SqlConnection connection =
                _databaseConnection.GetConnection();

            using SqlCommand command =
                new SqlCommand("dbo.ProcessDueCaseReminders", connection);

            command.CommandType = CommandType.StoredProcedure;

            command.Parameters.Add("@CurrentTime", SqlDbType.DateTime2)
                .Value = currentTime;

            command.Parameters.Add("@BatchSize", SqlDbType.Int)
                .Value = batchSize;

            connection.Open();

            using SqlDataReader reader = command.ExecuteReader();

            while (reader.Read())
            {
                dueReminders.Add(new ReminderItem
                {
                    ReminderId = reader.GetInt32(
                        reader.GetOrdinal("ReminderId")),

                    ScheduleId = reader.GetInt32(
                        reader.GetOrdinal("ScheduleId")),

                    NextReminderAt = reader.GetDateTime(
                        reader.GetOrdinal("PreviousReminderAt")),

                    ReminderIntervalHours = 24,

                    Status = "Active"
                });
            }

            return dueReminders;
        }
    }
}
