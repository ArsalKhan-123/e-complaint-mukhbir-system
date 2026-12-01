# E-Complaint & Mukhbir Authentication System

A full-stack crime reporting and case management web application designed to eliminate unverified FIRs through community-based informant (**Mukhbir**) verification and structured police station case tracking.

## Tech Stack
- **Frontend:** Next.js (React, TypeScript), Clerk Authentication
- **Backend:** C# (.NET 8) – ASP.NET Core Web API, ADO.NET
- **Database:** Microsoft SQL Server (Stored Procedures, Triggers, KPI Views)

## Core Workflow
1. **Citizen Intake:** Citizens sign in via Clerk and report incidents through a chat-guided intake flow with optional evidence upload.
2. **Mukhbir Verification:** Pending complaints are broadcast to registered Mukhbirs in the incident area (up to 10 per area) for eyewitness verification.
3. **FIR Conversion:** Upon Mukhbir confirmation, an official FIR is generated and the citizen is directed to the nearest police station.
4. **Station Case Handling & Reminders:** An investigating police officer is assigned, inquiry date/time schedules (`Pending` / `Completed`) are tracked, and recurring schedule reminders run until completion—protected by SQL Server triggers against duplicate writes and server overload.

## Repository Structure
- `backend/` – ASP.NET Core C# OOP models, repositories, services, and API controllers
- `frontend/` – Next.js / React web client with Clerk authentication
- `database/` – SQL Server schema, triggers, stored procedures, and KPI queries
- `docs/` – OOP & Database Lab proposals, ERD, and UML diagrams

## Team Members
- [Wajeeha Fatima] – [2026 S DS 102(B)]
- [Manqoosh Fatima] – [2026 S DS 70(B)]
- [Tahmoor ul Hassan] – [2026 S DS 82(B)]
- [Hassam e Ali] – [2026 S DS 58(B)]
- [Arsal Irfan] - [2026 S DS 101(B)]