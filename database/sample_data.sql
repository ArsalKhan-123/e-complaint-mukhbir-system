USE EComplaintMukhbirDb;
GO

-- Areas (one police station per area)
IF NOT EXISTS (SELECT 1 FROM dbo.Areas WHERE AreaName = N'Punjab')
    INSERT INTO dbo.Areas (AreaName, StationName, StationAddress)
    VALUES (N'Punjab', N'Model Town Police Station', N'Model Town Link Road, Lahore, Punjab');

IF NOT EXISTS (SELECT 1 FROM dbo.Areas WHERE AreaName = N'Sindh')
    INSERT INTO dbo.Areas (AreaName, StationName, StationAddress)
    VALUES (N'Sindh', N'Clifton Police Station', N'Khayaban-e-Iqbal, Clifton, Karachi, Sindh');

IF NOT EXISTS (SELECT 1 FROM dbo.Areas WHERE AreaName = N'Khyber Pakhtunkhwa')
    INSERT INTO dbo.Areas (AreaName, StationName, StationAddress)
    VALUES (N'Khyber Pakhtunkhwa', N'University Town Police Station', N'University Road, Peshawar, Khyber Pakhtunkhwa');

IF NOT EXISTS (SELECT 1 FROM dbo.Areas WHERE AreaName = N'Balochistan')
    INSERT INTO dbo.Areas (AreaName, StationName, StationAddress)
    VALUES (N'Balochistan', N'Jinnah Town Police Station', N'Jinnah Town, Quetta, Balochistan');

IF NOT EXISTS (SELECT 1 FROM dbo.Areas WHERE AreaName = N'ICT, AJK & Gilgit-Baltistan')
    INSERT INTO dbo.Areas (AreaName, StationName, StationAddress)
    VALUES (N'ICT, AJK & Gilgit-Baltistan', N'Kohsar Police Station', N'Sector F-6, Islamabad');

-- Crime categories
IF NOT EXISTS (SELECT 1 FROM dbo.CrimeCategories WHERE CategoryName = N'Theft')
    INSERT INTO dbo.CrimeCategories (CategoryName, SeverityLevel) VALUES (N'Theft', N'Medium');

IF NOT EXISTS (SELECT 1 FROM dbo.CrimeCategories WHERE CategoryName = N'Assault')
    INSERT INTO dbo.CrimeCategories (CategoryName, SeverityLevel) VALUES (N'Assault', N'High');

IF NOT EXISTS (SELECT 1 FROM dbo.CrimeCategories WHERE CategoryName = N'Fraud')
    INSERT INTO dbo.CrimeCategories (CategoryName, SeverityLevel) VALUES (N'Fraud', N'High');

IF NOT EXISTS (SELECT 1 FROM dbo.CrimeCategories WHERE CategoryName = N'Harassment')
    INSERT INTO dbo.CrimeCategories (CategoryName, SeverityLevel) VALUES (N'Harassment', N'High');

IF NOT EXISTS (SELECT 1 FROM dbo.CrimeCategories WHERE CategoryName = N'Vandalism')
    INSERT INTO dbo.CrimeCategories (CategoryName, SeverityLevel) VALUES (N'Vandalism', N'Low');

IF NOT EXISTS (SELECT 1 FROM dbo.CrimeCategories WHERE CategoryName = N'Cybercrime')
    INSERT INTO dbo.CrimeCategories (CategoryName, SeverityLevel) VALUES (N'Cybercrime', N'High');

IF NOT EXISTS (SELECT 1 FROM dbo.CrimeCategories WHERE CategoryName = N'Domestic Dispute')
    INSERT INTO dbo.CrimeCategories (CategoryName, SeverityLevel) VALUES (N'Domestic Dispute', N'Medium');

IF NOT EXISTS (SELECT 1 FROM dbo.CrimeCategories WHERE CategoryName = N'Missing Person')
    INSERT INTO dbo.CrimeCategories (CategoryName, SeverityLevel) VALUES (N'Missing Person', N'High');

IF NOT EXISTS (SELECT 1 FROM dbo.CrimeCategories WHERE CategoryName = N'Other')
    INSERT INTO dbo.CrimeCategories (CategoryName, SeverityLevel) VALUES (N'Other', N'Medium');
GO
