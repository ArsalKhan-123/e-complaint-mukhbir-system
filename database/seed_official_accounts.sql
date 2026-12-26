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