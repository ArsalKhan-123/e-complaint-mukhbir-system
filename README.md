# E-Complaint & Mukhbir System

An E-Complaint & Mukhbir Authentication System built with **Next.js**, **ASP.NET Core**, and **SQL Server**. It supports area-mapped complaint registration, AI-assisted incident summarization, local informant (`Mukhbir`) verification workflows, and police officer/case scheduling.

## Tech Stack

- **Frontend:** Next.js (TypeScript), React, Tailwind CSS, Clerk Authentication
- **Backend:** ASP.NET Core Web API (C# / .NET)
- **Database:** Microsoft SQL Server (T-SQL)

## Repository Structure

```text
e-complaint-mukhbir-system/
├── backend/
│   └── EComplaint.Api/      # ASP.NET Core Web API & business logic
├── database/                # SQL Server schemas, views, and scripts
├── frontend/                # Next.js web application
├── ASSUMPTIONS.md           # Project assumptions and design notes
├── Member4_README.md        # Member 4 SQL views, tests, and API notes
└── README.md                # Project documentation
```

## Getting Started

### Prerequisites
- [.NET SDK](https://dotnet.microsoft.com/) (for `backend/EComplaint.Api`)
- [Node.js](https://nodejs.org/) (for `frontend/`)
- Microsoft SQL Server / SQL Server Management Studio (SSMS)
- A Clerk account for frontend authentication keys

### 1. Database Setup
1. Open SQL Server Management Studio (SSMS).
2. Run the SQL scripts inside the `database/` folder to create the database, tables, and views.

### 2. Backend Setup (`backend/EComplaint.Api`)
1. Update `appsettings.Development.json` with your local SQL Server connection string.
2. Restore packages and run the API:
   ```bash
   cd backend/EComplaint.Api
   dotnet restore
   dotnet run
   ```

### 3. Frontend Setup (`frontend`)
1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Create a `.env.local` file inside `frontend/` with your Clerk and backend API environment variables (do **not** commit this file).
3. Start the development server:
   ```bash
   npm run dev
   ```

## Contributing Guidelines

- **Never push directly to `main`.** Create a feature branch for your module:
  ```bash
  git switch -c feat/your-module-name
  ```
- Open a Pull Request (PR) to merge your changes into `main`.
- Keep module-specific notes in separate files (e.g., `docs/` or `<Module>_README.md`) instead of overwriting the root `README.md`.
- Never commit secrets (`.env.local`, API keys, or production credentials) or build artifacts (`obj/`, `bin/`, `.next/`, `node_modules/`).

## Contributors

Thanks to all group members contributing to this project (see the GitHub Contributors section for the full list).