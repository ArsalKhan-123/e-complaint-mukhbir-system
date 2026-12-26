import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleSlash,
  Database,
  KeyRound,
  Layers,
  ShieldAlert,
  Terminal,
  TriangleAlert,
} from "lucide-react";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { RequireAuth } from "@/components/shared/require-auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Documentation",
  description: "Architecture, API mapping, authentication notes and backend limitations.",
};

const endpointGroups = [
  {
    group: "Account, profile & lookups",
    auth: "Clerk bearer token ([Authorize])",
    screens: "My profile, File a complaint, Dashboard",
    endpoints: [
      "GET /api/me",
      "POST /api/me/sync",
      "PUT /api/me",
      "GET /api/areas",
      "GET /api/categories",
    ],
  },
  {
    group: "Complaint intake",
    auth: "Clerk bearer token ([Authorize], Complainant only)",
    screens: "File a complaint",
    endpoints: ["POST /api/complaints"],
  },
  {
    group: "Dashboards, history & KPIs",
    auth: "Clerk bearer token ([Authorize])",
    screens: "Dashboard, Complaints, Complaint timeline",
    endpoints: [
      "GET /api/dashboard/sections",
      "GET /api/dashboard/summary-cards",
      "GET /api/dashboard/charts",
      "GET /api/history",
      "GET /api/history/complaints/{complaintId}/timeline",
      "GET /api/kpis/station?stationName=",
      "GET /api/kpis/overall",
    ],
  },
  {
    group: "Mukhbir verification",
    auth: "Clerk bearer token ([Authorize], Mukhbir only)",
    screens: "Verification",
    endpoints: [
      "GET /api/mukhbir/notifications",
      "POST /api/mukhbir/verify",
      "POST /api/mukhbir/test-tamper-lock/{complaintId}",
    ],
  },
  {
    group: "Case schedules",
    auth: "Clerk bearer token ([Authorize], PoliceOfficer only)",
    screens: "Schedules",
    endpoints: [
      "GET /api/CaseSchedule",
      "POST /api/CaseSchedule",
      "PUT /api/CaseSchedule/{id}/complete",
      "PUT /api/CaseSchedule/case/{firId}/complete",
    ],
  },
  {
    group: "Reminders",
    auth: "Clerk bearer token ([Authorize], PoliceOfficer only)",
    screens: "Reminders",
    endpoints: [
      "GET /api/Reminder",
      "GET /api/Reminder/active",
      "POST /api/Reminder",
      "PUT /api/Reminder/{id}/complete",
    ],
  },
  {
    group: "Notifications",
    auth: "Clerk bearer token ([Authorize], own rows)",
    screens: "Notifications, topbar bell, sidebar badge",
    endpoints: [
      "GET /api/Notification",
      "GET /api/Notification/unread",
      "PUT /api/Notification/{id}/read",
      "DELETE /api/Notification/{id}",
    ],
  },
];

const unavailable = [
  "Evidence upload and file download/serving",
  "FIR and officer lookup endpoints (creating a schedule needs a numeric FIR ID)",
  "Complaint editing, withdrawal, deletion or status changes beyond Mukhbir verify/reject",
  "Area or crime category management endpoints",
  "Schedule rescheduling, reassignment or deletion; reminder editing or deletion",
  "Server-side search, filtering, sorting or pagination",
  "An admin UI for provisioning Mukhbir and Police Officer accounts",
  "Custom 2FA or OTP infrastructure outside Clerk",
];

export default function DocsPage() {
  return (
    <RequireAuth>
      <div className="space-y-8">
      <PageHeader
        eyebrow="Reference"
        title="Documentation"
        description="How the frontend is wired to the checked-in ASP.NET Core API, what each role can do, and where the backend stops."
        actions={
          <Badge variant="secondary" className="gap-1.5">
            <BookOpen className="size-3" />
            Backend-wired reference
          </Badge>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="size-4 text-[#c4b5fd]" />
              Architecture at a glance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-zinc-400">
            <p>
              This frontend is a Next.js App Router application built with TypeScript, Tailwind CSS v4,
              shadcn-style Radix primitives, Lucide icons, Motion animations, React Hook Form with Zod,
              TanStack Query and Clerk. Every data screen fetches an existing endpoint through one shared
              typed client — there are no mock arrays, generated statistics or simulated mutations.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["lib/api/client.ts", "One fetch wrapper: base URL, bearer token, JSON/text parsing, error extraction and retry hints."],
                ["lib/api/*.ts", "Typed endpoint functions for account, complaints, dashboards, Mukhbir, schedules, reminders and notifications."],
                ["hooks/*.ts", "TanStack Query hooks that attach the Clerk session token to every authenticated request."],
                ["components/*", "App shell, shared states, role gates, dashboard visualisations and feature views."],
                ["app/(workspace)/*", "Workspace routes sharing the sidebar, topbar and breadcrumbs; each protected route is wrapped in RequireAuth."],
              ].map(([file, description]) => (
                <div key={file} className="rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
                  <code className="font-mono text-[11px] text-[#c4b5fd]">{file}</code>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{description}</p>
                </div>
              ))}
            </div>
            <p>
              The base URL comes from <code className="rounded bg-white/[0.06] px-1 py-0.5 font-mono text-[12px] text-zinc-200">NEXT_PUBLIC_API_BASE_URL</code>{" "}
              (default <code className="font-mono text-[12px] text-zinc-300">http://localhost:5068</code>).
              Plain-text endpoints from Module 5 are read as text, not JSON. Business failures from the
              verification endpoint are surfaced exactly as returned and never shown as success unless
              the response confirms it.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-emerald-300" />
              Authentication &amp; environment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-zinc-400">
            <p>
              All roles sign in through Clerk. Only complainants can create their own account.
              Mukhbir and police officer accounts are pre-provisioned in{" "}
              <code className="font-mono text-[11px] text-zinc-300">dbo.Users</code> for each area by
              the administrator and sign in with their assigned credentials. Clerk handles email
              verification; there is no separate OTP/nodemailer flow in the backend.
            </p>
            <p>
              Every protected request calls Clerk&apos;s{" "}
              <code className="font-mono text-[11px] text-zinc-300">getToken()</code> and sends the
              session token as{" "}
              <code className="font-mono text-[11px] text-zinc-300">Authorization: Bearer …</code>.
              The API validates the RS256 JWT against{" "}
              <code className="font-mono text-[11px] text-zinc-300">Clerk:Issuer</code>, resolves your
              row in <code className="font-mono text-[11px] text-zinc-300">dbo.Users</code>, and
              enforces the role server-side.
            </p>
            <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3 font-mono text-[10px] leading-relaxed text-zinc-500">
              NEXT_PUBLIC_API_BASE_URL=http://localhost:5068
              <br />
              NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=…
              <br />
              CLERK_SECRET_KEY=…
            </div>
            <p>
              The first <code className="font-mono text-[11px] text-zinc-300">GET /api/me</code> for
              a brand-new Clerk account inserts a Complainant row automatically. Staff accounts must
              already exist in <code className="font-mono text-[11px] text-zinc-300">dbo.Users</code>{" "}
              (and <code className="font-mono text-[11px] text-zinc-300">dbo.PoliceOfficers</code>{" "}
              for officers); inactive or unlinked profiles receive{" "}
              <span className="text-zinc-200">403</span>.{" "}
              <code className="font-mono text-[11px] text-zinc-300">NEXT_PUBLIC_API_SYNC_ENABLED</code>{" "}
              remains in <code className="font-mono text-[11px]">.env.local</code> but is not read by
              the frontend.
            </p>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-50">Endpoint → screen map</h2>
          <p className="mt-1 text-xs text-zinc-500">
            The surface used by this frontend. The template{" "}
            <code className="font-mono text-[11px]">GET /weatherforecast</code> is intentionally not exposed.
            Legacy compatibility routes such as{" "}
            <code className="font-mono text-[11px]">GET /api/mukhbir/list</code> and{" "}
            <code className="font-mono text-[11px]">GET /api/Reminder/active/&#123;userId&#125;</code>{" "}
            exist in the API but are not needed by the UI because identity comes from the token.
          </p>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          {endpointGroups.map((group) => (
            <Card key={group.group}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{group.group}</CardTitle>
                  <Badge variant="success">{group.auth}</Badge>
                </div>
                <p className="mt-1 text-xs text-zinc-500">Used by: {group.screens}</p>
              </CardHeader>
              <CardContent className="pt-1">
                <ul className="space-y-2">
                  {group.endpoints.map((endpoint) => (
                    <li key={endpoint} className="flex items-start gap-2">
                      <Terminal className="mt-0.5 size-3.5 shrink-0 text-zinc-600" />
                      <code className="break-all font-mono text-[11px] leading-relaxed text-zinc-300">
                        {endpoint}
                      </code>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-50">Role scopes</h2>
          <p className="mt-1 text-xs text-zinc-500">
            The backend resolves your role from the Clerk token and scopes every response and
            mutation. The UI mirrors this with role-gated pages and hides unrelated sidebar entries.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            {
              role: "Complainant",
              colour: "text-sky-300",
              items: [
                "Self sign-up via Clerk; profile auto-provisioned on first /api/me call",
                "Update CNIC, phone and area in My profile",
                "File complaints with area, category, incident time and optional summary",
                "Own complaint history, timelines, summary cards and charts",
              ],
            },
            {
              role: "Mukhbir",
              colour: "text-[#c4b5fd]",
              items: [
                "Assigned account seeded in dbo.Users with an area",
                "Own verification queue and decision history",
                "Verify or reject with mandatory remarks (10+ characters)",
                "Verification creates an FIR in the same transaction; tamper diagnostic available",
              ],
            },
            {
              role: "PoliceOfficer",
              colour: "text-emerald-300",
              items: [
                "Assigned account seeded with officer record and station area",
                "Own case schedules for FIRs at the officer's station area",
                "Own follow-up reminders and station vs overall KPIs",
                "Persistent per-user notifications from due reminders",
              ],
            },
          ].map((scope) => (
            <Card key={scope.role}>
              <CardHeader className="pb-3">
                <CardTitle className={scope.colour}>{scope.role}</CardTitle>
              </CardHeader>
              <CardContent className="pt-1">
                <ul className="space-y-2.5">
                  {scope.items.map((item) => (
                    <li key={item} className="flex gap-2.5 text-xs leading-relaxed text-zinc-400">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <Notice tone="info" title="Server-side identity and role checks">
        Identity never comes from request bodies or route IDs chosen by the browser. Verification
        uses the signed-in Mukhbir&apos;s own queue, schedules and reminders belong to the signed-in
        Police Officer, notifications and history are filtered to the signed-in user, and complaint
        intake only accepts Complainant accounts. Role-restricted pages show an explanatory gate
        instead of calling endpoints the API would reject with 403.
      </Notice>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card className="border-amber-500/15">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="size-4 text-amber-300" />
              Backend limitations &amp; operational notes
            </CardTitle>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Verified from backend source. These are deliberate backend boundaries, not frontend
              workarounds.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                title: "Role assignment happens in the database",
                detail:
                  "Self sign-up always creates a Complainant. Mukhbir and Police Officer accounts, areas and officer records must be seeded by an administrator; there is no admin API or screen for it.",
              },
              {
                title: "Complaint routing depends on an active Mukhbir",
                detail:
                  "POST /api/complaints inserts the complaint as Pending and routes it to the least-loaded active Mukhbir in the selected area. If no active Mukhbir exists in that area, the complaint is still saved but no notification is created.",
              },
              {
                title: "FIR ID required for new schedules",
                detail:
                  "No FIR or officer lookup endpoint exists, so the Schedules dialog asks for a numeric FIR ID. The API accepts only FIRs that belong to the signed-in officer's station area and assigns the schedule to that officer.",
              },
              {
                title: "Reminders are officer-scoped",
                detail:
                  "Creation and completion use dbo.AddCaseReminder, dbo.CompleteCaseReminder and dbo.ProcessDueCaseReminders from database/stored_procedures.sql. A background worker polls due reminders every minute, advances the next reminder time and inserts a row into dbo.AppNotifications.",
              },
              {
                title: "Verification creates the FIR",
                detail:
                  "Verified complaints are completed and receive a generated FIR number (FIR-{year}-{complaintId:D3}); rejected complaints are completed as false reports without an FIR. Remarks are mandatory and at least 10 characters.",
              },
            ].map((note, index) => (
              <div key={note.title} className="flex gap-3 rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-amber-400/20 bg-amber-400/10 font-mono text-[10px] text-amber-300">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-200">{note.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">{note.detail}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CircleSlash className="size-4 text-zinc-400" />
                Intentionally not implemented
              </CardTitle>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                Features with no backing API. They are omitted rather than faked.
              </p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5">
                {unavailable.map((item) => (
                  <li key={item} className="flex gap-2.5 text-xs leading-relaxed text-zinc-400">
                    <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-amber-400/80" />
                    {item}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="size-4 text-sky-300" />
                SQL Server prerequisites
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-zinc-400">
              <p>
                Apply <code className="font-mono text-[11px] text-zinc-300">database/schema.sql</code>{" "}
                (creates the database, 11 tables including{" "}
                <code className="font-mono text-[11px] text-zinc-300">dbo.AppNotifications</code>, and
                batches with <code className="font-mono text-[11px] text-zinc-300">GO</code>), then{" "}
                <code className="font-mono text-[11px] text-zinc-300">Member4_Views.sql</code> (views{" "}
                <code className="font-mono text-[11px] text-zinc-300">dbo.vw_FullCaseHistory</code>{" "}
                and <code className="font-mono text-[11px] text-zinc-300">dbo.vw_StationKPIs</code>),{" "}
                <code className="font-mono text-[11px] text-zinc-300">triggers.sql</code> and{" "}
                <code className="font-mono text-[11px] text-zinc-300">stored_procedures.sql</code>.
              </p>
              <p>
                Seed areas, crime categories and users so the lookups, complaint routing and role
                dashboards have data to return. Sample and official-account seed scripts live in{" "}
                <code className="font-mono text-[11px] text-zinc-300">database/</code>.
              </p>
              <p>
                Backend configuration needs{" "}
                <code className="font-mono text-[11px] text-zinc-300">ConnectionStrings:DefaultConnection</code>{" "}
                and <code className="font-mono text-[11px] text-zinc-300">Clerk:Issuer</code>; set{" "}
                <code className="font-mono text-[11px] text-zinc-300">CLERK_SECRET_KEY</code> in the
                API environment to let the backend read Clerk directory details (name/email) during
                profile sync.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Terminal className="size-4 text-zinc-400" />
            Running the frontend
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs leading-relaxed text-zinc-400">
          <div className="rounded-xl border border-white/[0.06] bg-black/25 p-4 font-mono text-[11px] leading-relaxed text-zinc-300">
            <p>cd frontend</p>
            <p>npm install</p>
            <p>npm run dev&nbsp;&nbsp;&nbsp;# http://localhost:3000</p>
            <p>npx tsc --noEmit</p>
            <p>npm run lint</p>
            <p>npm run build</p>
          </div>
          <p>
            The public landing page is reachable without signing in. Every workspace route — Dashboard,
            Complaints, File a complaint, My profile, Verification, Schedules, Reminders, Notifications
            and Documentation — requires a Clerk session; role-restricted screens render a clear gate
            for other roles. If the API is unreachable, every module shows a descriptive error state
            with a retry action.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c4b5fd] hover:text-white">
              Open dashboard <ArrowRight className="size-3.5" />
            </Link>
            <span className="text-zinc-700">·</span>
            <Link href="/complaints/new" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c4b5fd] hover:text-white">
              File a complaint <ArrowRight className="size-3.5" />
            </Link>
            <span className="text-zinc-700">·</span>
            <Link href="/complaints" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c4b5fd] hover:text-white">
              Open complaints <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </CardContent>
      </Card>
      </div>
    </RequireAuth>
  );
}
