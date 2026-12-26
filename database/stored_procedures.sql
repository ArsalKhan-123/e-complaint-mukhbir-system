USE EComplaintMukhbirDb;
GO

-- Adds an active reminder for a pending case schedule.
CREATE OR ALTER PROCEDURE dbo.AddCaseReminder
    @ScheduleId INT,
    @NextReminderAt DATETIME2
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.CaseReminders (ScheduleId, NextReminderAt, [Count], Status)
    VALUES (@ScheduleId, @NextReminderAt, 0, N'Active');
END;
GO

-- Marks an active reminder as completed. Returns the affected row count.
CREATE OR ALTER PROCEDURE dbo.CompleteCaseReminder
    @ReminderId INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.CaseReminders
    SET Status = N'Completed'
    WHERE ReminderId = @ReminderId
      AND Status = N'Active';
END;
GO

-- Returns due active reminders for pending schedules and advances their schedule.
-- The returned column PreviousReminderAt is the due timestamp before advancing.
CREATE OR ALTER PROCEDURE dbo.ProcessDueCaseReminders
    @CurrentTime DATETIME2,
    @BatchSize INT
AS
BEGIN
    SET NOCOUNT ON;

    IF @BatchSize <= 0
        RETURN;

    CREATE TABLE #DueResults (
        ReminderId INT NOT NULL,
        ScheduleId INT NOT NULL,
        PreviousReminderAt DATETIME2 NOT NULL
    );

    ;WITH Due AS (
        SELECT TOP (@BatchSize) r.ReminderId
        FROM dbo.CaseReminders AS r
        INNER JOIN dbo.CaseSchedules AS s
            ON s.ScheduleId = r.ScheduleId
        WHERE r.Status = N'Active'
          AND r.NextReminderAt <= @CurrentTime
          AND s.CaseStatus = N'Pending'
        ORDER BY r.NextReminderAt ASC, r.ReminderId ASC
    )
    UPDATE r
    SET NextReminderAt = DATEADD(HOUR, 24, r.NextReminderAt),
        [Count] = r.[Count] + 1
    OUTPUT inserted.ReminderId,
           inserted.ScheduleId,
           deleted.NextReminderAt
        INTO #DueResults (ReminderId, ScheduleId, PreviousReminderAt)
    FROM dbo.CaseReminders AS r
    INNER JOIN Due AS d
        ON d.ReminderId = r.ReminderId;

    SELECT
        d.ReminderId,
        d.ScheduleId,
        p.UserId,
        d.PreviousReminderAt
    FROM #DueResults AS d
    INNER JOIN dbo.CaseSchedules AS s
        ON s.ScheduleId = d.ScheduleId
    INNER JOIN dbo.PoliceOfficers AS p
        ON p.OfficerId = s.AssignedOfficerId;
END;
GO
