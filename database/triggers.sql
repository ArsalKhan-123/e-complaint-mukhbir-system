USE EComplaintMukhbirDb;
GO

-- 1. Enforce max 2 active Mukhbirs per Lahore sector
IF OBJECT_ID('trg_EnforceMaxMukhbirs', 'TR') IS NOT NULL
    DROP TRIGGER trg_EnforceMaxMukhbirs;
GO

CREATE TRIGGER trg_EnforceMaxMukhbirs
ON Users
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (SELECT 1 FROM inserted WHERE Role = 'Mukhbir' AND IsActive = 1 AND AreaId IS NOT NULL)
    BEGIN
        IF EXISTS (
            SELECT u.AreaId
            FROM Users u
            WHERE u.Role = 'Mukhbir'
              AND u.IsActive = 1
              AND u.AreaId IN (SELECT AreaId FROM inserted WHERE AreaId IS NOT NULL)
            GROUP BY u.AreaId
            HAVING COUNT(*) > 2
        )
        BEGIN
            RAISERROR('Area Constraint Violation: Maximum 2 active Mukhbirs allowed per sector.', 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END
    END
END;
GO

-- 2. Enforce max 10 active Mukhbirs across the entire system (5 sectors x 2)
IF OBJECT_ID('trg_EnforceMaxTotalMukhbirs', 'TR') IS NOT NULL
    DROP TRIGGER trg_EnforceMaxTotalMukhbirs;
GO

CREATE TRIGGER trg_EnforceMaxTotalMukhbirs
ON Users
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (SELECT 1 FROM inserted WHERE Role = 'Mukhbir' AND IsActive = 1)
    BEGIN
        DECLARE @TotalActiveMukhbirs INT;
        SELECT @TotalActiveMukhbirs = COUNT(*)
        FROM Users
        WHERE Role = 'Mukhbir' AND IsActive = 1;

        IF @TotalActiveMukhbirs > 10
        BEGIN
            RAISERROR('System Rule Violation: Maximum 10 active Mukhbirs are allowed across all sectors.', 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END
    END
END;
GO

-- 3. Lock Completed complaints permanently against tampering or deletion
CREATE OR ALTER TRIGGER trg_LockVerifiedComplaint
ON Complaints
AFTER UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (SELECT 1 FROM deleted WHERE Status = 'Complete')
    BEGIN
        RAISERROR('Integrity Violation: Cannot modify or delete a completed complaint once an official FIR or verification decision is recorded.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END
END;
GO