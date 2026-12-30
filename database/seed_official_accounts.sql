USE EComplaintMukhbirDb;
GO

-- Official Clerk accounts linked to dbo.Users / dbo.PoliceOfficers.
-- Passwords live only in Clerk and in the ignored local credentials file.
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = N'user_3NyXztr2e8cc4TbNLdtcNj1abib')
BEGIN
    INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
    VALUES (N'user_3NyXztr2e8cc4TbNLdtcNj1abib', 1, N'Punjab Mukhbir', N'arsalirfan006+mukhbir.punjab@gmail.com', N'Mukhbir', 1);
END
GO
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = N'user_3NyY06QvOEP8l6XAV3n48lnx9Lm')
BEGIN
    INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
    VALUES (N'user_3NyY06QvOEP8l6XAV3n48lnx9Lm', 1, N'Punjab Police Officer', N'arsalirfan006+officer.punjab@gmail.com', N'PoliceOfficer', 1);
    DECLARE @UserId INT = SCOPE_IDENTITY();
    IF NOT EXISTS (SELECT 1 FROM dbo.PoliceOfficers WHERE UserId = @UserId)
    BEGIN
        INSERT INTO dbo.PoliceOfficers (UserId, AreaId, BadgeNumber, Rank, StationName, IsActive)
        SELECT @UserId, 1, N'OFF-PB-01', N'Sub-Inspector', a.StationName, 1
        FROM dbo.Areas AS a WHERE a.AreaId = 1;
    END
END
GO
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = N'user_3NyY0ELK5tU0thVGJ7e5iB7lCw0')
BEGIN
    INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
    VALUES (N'user_3NyY0ELK5tU0thVGJ7e5iB7lCw0', 2, N'Sindh Mukhbir', N'arsalirfan006+mukhbir.sindh@gmail.com', N'Mukhbir', 1);
END
GO
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = N'user_3NyY0KPqdsLxJrPGlly9teeQUg4')
BEGIN
    INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
    VALUES (N'user_3NyY0KPqdsLxJrPGlly9teeQUg4', 2, N'Sindh Police Officer', N'arsalirfan006+officer.sindh@gmail.com', N'PoliceOfficer', 1);
    DECLARE @UserId INT = SCOPE_IDENTITY();
    IF NOT EXISTS (SELECT 1 FROM dbo.PoliceOfficers WHERE UserId = @UserId)
    BEGIN
        INSERT INTO dbo.PoliceOfficers (UserId, AreaId, BadgeNumber, Rank, StationName, IsActive)
        SELECT @UserId, 2, N'OFF-SD-01', N'Sub-Inspector', a.StationName, 1
        FROM dbo.Areas AS a WHERE a.AreaId = 2;
    END
END
GO
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = N'user_3NyY0SNPf8GcY0J7Z39b3v8duMr')
BEGIN
    INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
    VALUES (N'user_3NyY0SNPf8GcY0J7Z39b3v8duMr', 3, N'Khyber Pakhtunkhwa Mukhbir', N'arsalirfan006+mukhbir.khyberpakhtunkhwa@gmail.com', N'Mukhbir', 1);
END
GO
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = N'user_3NyY0VUpjyHbr7BaLRRovtDZyjR')
BEGIN
    INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
    VALUES (N'user_3NyY0VUpjyHbr7BaLRRovtDZyjR', 3, N'Khyber Pakhtunkhwa Police Officer', N'arsalirfan006+officer.khyberpakhtunkhwa@gmail.com', N'PoliceOfficer', 1);
    DECLARE @UserId INT = SCOPE_IDENTITY();
    IF NOT EXISTS (SELECT 1 FROM dbo.PoliceOfficers WHERE UserId = @UserId)
    BEGIN
        INSERT INTO dbo.PoliceOfficers (UserId, AreaId, BadgeNumber, Rank, StationName, IsActive)
        SELECT @UserId, 3, N'OFF-KP-01', N'Sub-Inspector', a.StationName, 1
        FROM dbo.Areas AS a WHERE a.AreaId = 3;
    END
END
GO
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = N'user_3NyY0d5McwTFKfYRqOf70qZRO3W')
BEGIN
    INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
    VALUES (N'user_3NyY0d5McwTFKfYRqOf70qZRO3W', 4, N'Balochistan Mukhbir', N'arsalirfan006+mukhbir.balochistan@gmail.com', N'Mukhbir', 1);
END
GO
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = N'user_3NyY0hFcum6VcJk4Q64OINzCCLM')
BEGIN
    INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
    VALUES (N'user_3NyY0hFcum6VcJk4Q64OINzCCLM', 4, N'Balochistan Police Officer', N'arsalirfan006+officer.balochistan@gmail.com', N'PoliceOfficer', 1);
    DECLARE @UserId INT = SCOPE_IDENTITY();
    IF NOT EXISTS (SELECT 1 FROM dbo.PoliceOfficers WHERE UserId = @UserId)
    BEGIN
        INSERT INTO dbo.PoliceOfficers (UserId, AreaId, BadgeNumber, Rank, StationName, IsActive)
        SELECT @UserId, 4, N'OFF-BL-01', N'Sub-Inspector', a.StationName, 1
        FROM dbo.Areas AS a WHERE a.AreaId = 4;
    END
END
GO
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = N'user_3NyY0oU5bB3k9LAiavQVnXxrzW5')
BEGIN
    INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
    VALUES (N'user_3NyY0oU5bB3k9LAiavQVnXxrzW5', 5, N'ICT, AJK & Gilgit-Baltistan Mukhbir', N'arsalirfan006+mukhbir.islamabad@gmail.com', N'Mukhbir', 1);
END
GO
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE ClerkUserId = N'user_3NyY0wHhJI4L3vvyswnIdsrtJJk')
BEGIN
    INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
    VALUES (N'user_3NyY0wHhJI4L3vvyswnIdsrtJJk', 5, N'ICT, AJK & Gilgit-Baltistan Police Officer', N'arsalirfan006+officer.islamabad@gmail.com', N'PoliceOfficer', 1);
    DECLARE @UserId INT = SCOPE_IDENTITY();
    IF NOT EXISTS (SELECT 1 FROM dbo.PoliceOfficers WHERE UserId = @UserId)
    BEGIN
        INSERT INTO dbo.PoliceOfficers (UserId, AreaId, BadgeNumber, Rank, StationName, IsActive)
        SELECT @UserId, 5, N'OFF-IS-01', N'Sub-Inspector', a.StationName, 1
        FROM dbo.Areas AS a WHERE a.AreaId = 5;
    END
END
GO
-- Additional fixed staff accounts. The script is idempotent: it matches an existing row by
-- ClerkUserId or Email, promotes an auto-provisioned Complainant row to the intended staff
-- role, and cleans up leftover placeholder rows for the same email.
SET NOCOUNT ON;

DECLARE @NewStaff TABLE (
    StaffId INT IDENTITY(1,1) PRIMARY KEY,
    ClerkUserId NVARCHAR(128) NOT NULL,
    AreaName NVARCHAR(120) NOT NULL,
    FullName NVARCHAR(150) NOT NULL,
    Email NVARCHAR(255) NOT NULL,
    Role NVARCHAR(30) NOT NULL,
    BadgeNumber NVARCHAR(50) NULL,
    OfficerRank NVARCHAR(80) NULL
);

INSERT INTO @NewStaff (ClerkUserId, AreaName, FullName, Email, Role, BadgeNumber, OfficerRank)
VALUES
    (N'user_3O9Hk9ulhhtlQYmlDQUCk8MlZ8K', N'Punjab', N'Punjab Mukhbir (Complaint)', N'mukhbirecomplaint@gmail.com', N'Mukhbir', NULL, NULL),
    (N'user_3O9K5iaGAlHEtoBQbhOht9QtedO', N'Punjab', N'Punjab Police Officer (Complaint)', N'officerecomplaint@gmail.com', N'PoliceOfficer', N'OFF-001', N'Sub-Inspector');

DECLARE @StaffId INT = 1,
        @StaffCount INT = (SELECT COUNT(*) FROM @NewStaff),
        @TargetClerkId NVARCHAR(128),
        @AreaName NVARCHAR(120),
        @FullName NVARCHAR(150),
        @Email NVARCHAR(255),
        @Role NVARCHAR(30),
        @BadgeNumber NVARCHAR(50),
        @OfficerRank NVARCHAR(80),
        @AreaId INT,
        @StationName NVARCHAR(150),
        @UserId INT;

WHILE @StaffId <= @StaffCount
BEGIN
    SELECT
        @TargetClerkId = ClerkUserId,
        @AreaName = AreaName,
        @FullName = FullName,
        @Email = Email,
        @Role = Role,
        @BadgeNumber = BadgeNumber,
        @OfficerRank = OfficerRank
    FROM @NewStaff
    WHERE StaffId = @StaffId;

    SELECT @AreaId = AreaId, @StationName = StationName
    FROM dbo.Areas
    WHERE AreaName = @AreaName;

    IF @AreaId IS NULL
    BEGIN
        RAISERROR(N'Area "%s" is missing. Run database/sample_data.sql first.', 16, 1, @AreaName);
        RETURN;
    END

    SET @UserId = NULL;

    SELECT TOP (1) @UserId = UserId
    FROM dbo.Users
    WHERE ClerkUserId = @TargetClerkId;

    IF @UserId IS NULL
    BEGIN
        SELECT TOP (1) @UserId = UserId
        FROM dbo.Users
        WHERE Email = @Email
        ORDER BY CASE WHEN ClerkUserId LIKE N'PENDING_CLERK_ID%' THEN 1 ELSE 0 END, UserId;
    END

    IF @UserId IS NULL
    BEGIN
        INSERT INTO dbo.Users (ClerkUserId, AreaId, FullName, Email, Role, IsActive)
        VALUES (@TargetClerkId, @AreaId, @FullName, @Email, @Role, 1);
        SET @UserId = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        UPDATE dbo.Users
        SET ClerkUserId = CASE
                WHEN @TargetClerkId NOT LIKE N'PENDING_CLERK_ID%' THEN @TargetClerkId
                ELSE ClerkUserId
            END,
            AreaId = @AreaId,
            FullName = @FullName,
            Email = @Email,
            Role = @Role,
            IsActive = 1
        WHERE UserId = @UserId;
    END

    DELETE FROM dbo.Users
    WHERE Email = @Email
      AND UserId <> @UserId
      AND ClerkUserId LIKE N'PENDING_CLERK_ID%';

    IF @Role = N'PoliceOfficer' AND @BadgeNumber IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM dbo.PoliceOfficers WHERE UserId = @UserId)
        BEGIN
            UPDATE dbo.PoliceOfficers
            SET AreaId = @AreaId,
                BadgeNumber = @BadgeNumber,
                Rank = @OfficerRank,
                StationName = @StationName,
                IsActive = 1
            WHERE UserId = @UserId;
        END
        ELSE
        BEGIN
            INSERT INTO dbo.PoliceOfficers (UserId, AreaId, BadgeNumber, Rank, StationName, IsActive)
            VALUES (@UserId, @AreaId, @BadgeNumber, @OfficerRank, @StationName, 1);
        END
    END

    SET @StaffId += 1;
END
GO

-- Keep one official Clerk-linked Punjab Mukhbir and one official Police Officer active.
-- Older seeded Punjab staff are retained for history, reassigned to the official staff,
-- and deactivated so complaints and FIR alerts always route to the accounts used for sign-in.
SET NOCOUNT ON;

DECLARE @PunjabAreaId INT,
        @OfficialMukhbirId INT,
        @OfficialOfficerUserId INT,
        @OfficialOfficerId INT,
        @OldMukhbirId INT,
        @OldOfficerUserId INT,
        @OldOfficerId INT;

SELECT @PunjabAreaId = AreaId
FROM dbo.Areas
WHERE AreaName = N'Punjab';

SELECT @OfficialMukhbirId = UserId
FROM dbo.Users
WHERE ClerkUserId = N'user_3O9Hk9ulhhtlQYmlDQUCk8MlZ8K';

SELECT @OfficialOfficerUserId = UserId
FROM dbo.Users
WHERE ClerkUserId = N'user_3O9K5iaGAlHEtoBQbhOht9QtedO';

SELECT @OfficialOfficerId = OfficerId
FROM dbo.PoliceOfficers
WHERE UserId = @OfficialOfficerUserId;

SELECT @OldMukhbirId = UserId
FROM dbo.Users
WHERE ClerkUserId = N'user_3NyXztr2e8cc4TbNLdtcNj1abib';

SELECT @OldOfficerUserId = UserId
FROM dbo.Users
WHERE ClerkUserId = N'user_3NyY06QvOEP8l6XAV3n48lnx9Lm';

SELECT @OldOfficerId = OfficerId
FROM dbo.PoliceOfficers
WHERE UserId = @OldOfficerUserId;

IF @PunjabAreaId IS NOT NULL
   AND @OfficialMukhbirId IS NOT NULL
   AND @OfficialOfficerUserId IS NOT NULL
   AND @OfficialOfficerId IS NOT NULL
BEGIN
    IF @OldMukhbirId IS NOT NULL AND @OldMukhbirId <> @OfficialMukhbirId
    BEGIN
        UPDATE dbo.MukhbirNotifications
        SET MukhbirUserId = @OfficialMukhbirId
        WHERE MukhbirUserId = @OldMukhbirId;

        UPDATE dbo.FIRS
        SET VerifiedByMukhbirId = @OfficialMukhbirId
        WHERE VerifiedByMukhbirId = @OldMukhbirId;

        UPDATE dbo.AppNotifications
        SET UserId = @OfficialMukhbirId
        WHERE UserId = @OldMukhbirId;

        UPDATE dbo.Users
        SET IsActive = 0
        WHERE UserId = @OldMukhbirId;
    END

    IF @OldOfficerId IS NOT NULL AND @OldOfficerId <> @OfficialOfficerId
    BEGIN
        UPDATE dbo.CaseSchedules
        SET AssignedOfficerId = @OfficialOfficerId
        WHERE AssignedOfficerId = @OldOfficerId;

        UPDATE dbo.PoliceOfficers
        SET IsActive = 0
        WHERE OfficerId = @OldOfficerId;
    END

    IF @OldOfficerUserId IS NOT NULL AND @OldOfficerUserId <> @OfficialOfficerUserId
    BEGIN
        UPDATE dbo.AppNotifications
        SET UserId = @OfficialOfficerUserId
        WHERE UserId = @OldOfficerUserId;

        UPDATE dbo.Users
        SET IsActive = 0
        WHERE UserId = @OldOfficerUserId;
    END
END
GO
