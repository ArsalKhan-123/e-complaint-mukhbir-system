import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  FilePlus2,
  FolderOpen,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { RequireAuth } from "@/components/shared/require-auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Help & guide",
  description: "How to use the complaint, verification, case schedule and reminder workspaces.",
};

const roles = [
  {
    role: "Complainant",
    colour: "text-sky-300",
    intro: "File a complaint and follow its progress.",
    steps: [
      "Complete your CNIC, phone number and area in My profile so the station can contact you.",
      "Open File a complaint, choose the area and category, and describe what happened.",
      "Track the case from My complaints or the dashboard. Updates appear on the complaint timeline.",
    ],
  },
  {
    role: "Mukhbir",
    colour: "text-[#c4b5fd]",
    intro: "Review complaints assigned to your area.",
    steps: [
      "Open Verification to see new complaints waiting for review.",
      "Read the complaint details, then choose Verify or Reject and add remarks of at least 10 characters.",
      "A verified complaint creates an FIR for the station automatically. Rejected complaints are recorded as false reports.",
    ],
  },
  {
    role: "PoliceOfficer",
    colour: "text-emerald-300",
    intro: "Manage FIR schedules and follow-up reminders.",
    steps: [
      "Open Schedules to create an inquiry schedule for an FIR assigned to your station area.",
      "Use Reminders to set follow-up dates for your pending schedules and mark reminders complete when done.",
      "Mark individual schedules or all pending schedules for a case as completed when the work is finished.",
    ],
  },
];

const faqs = [
  {
    title: "Why can't I open a particular screen?",
    detail:
      "Each workspace is limited to the role it was designed for. If a screen is not available to your account, the page explains which role is required and offers links back to your dashboard and complaints.",
  },
  {
    title: "How will I know when something needs my attention?",
    detail:
      "The bell in the top bar and the Notifications page show new complaint assignments, new FIRs and due follow-up reminders for your account. Unread items also appear as a badge in the sidebar.",
  },
  {
    title: "What do the complaint statuses mean?",
    detail:
      "Pending means the complaint is waiting for Mukhbir review. Verified means a Mukhbir accepted it and an FIR was created. False report means it was rejected. A case is shown as completed once its schedules are finished.",
  },
  {
    title: "Can I edit a complaint or change my area after submitting?",
    detail:
      "Complaints cannot be edited after submission. Complainants can update their phone, CNIC and area from My profile; staff accounts can update their phone and CNIC.",
  },
];

export default function HelpPage() {
  return (
    <RequireAuth>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Help"
          title="Help & guide"
          description="A quick guide to filing complaints, verifying reports, managing schedules and staying on top of notifications."
          actions={
            <Badge variant="secondary" className="gap-1.5">
              <BookOpen className="size-3" />
              User guide
            </Badge>
          }
        />

        <Notice tone="info" title="Getting started">
          Sign in with the account issued for your role. Every workspace shows only the information
          and actions that belong to your account, so your dashboard is the best place to start.
        </Notice>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-zinc-50">Your role at a glance</h2>
            <p className="mt-1 text-xs text-zinc-500">
              The same workflow from three perspectives: report, verify and resolve.
            </p>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {roles.map((scope) => (
              <Card key={scope.role}>
                <CardHeader className="pb-3">
                  <CardTitle className={scope.colour}>{scope.role}</CardTitle>
                  <p className="text-xs leading-relaxed text-zinc-500">{scope.intro}</p>
                </CardHeader>
                <CardContent className="pt-1">
                  <ol className="space-y-3">
                    {scope.steps.map((step, index) => (
                      <li key={step} className="flex gap-2.5 text-xs leading-relaxed text-zinc-400">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] font-mono text-[10px] text-zinc-300">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-zinc-50">How a complaint moves forward</h2>
            <p className="mt-1 text-xs text-zinc-500">
              Follow each stage from your complaints list and timeline.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              {
                icon: FilePlus2,
                title: "1. Filed",
                detail: "A Complainant submits the incident details. The complaint is saved as Pending.",
              },
              {
                icon: ShieldCheck,
                title: "2. Reviewed",
                detail: "A Mukhbir in the same area reads the complaint and records a decision with remarks.",
              },
              {
                icon: CalendarClock,
                title: "3. Scheduled",
                detail: "For a verified complaint, an FIR is created and a Police Officer schedules the inquiry.",
              },
              {
                icon: CheckCircle2,
                title: "4. Completed",
                detail: "Schedules and reminders are completed as the case is handled at the station.",
              },
            ].map((step) => (
              <Card key={step.title} className="p-4">
                <span className="flex size-9 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03] text-[#c4b5fd]">
                  <step.icon className="size-4" />
                </span>
                <p className="mt-3 text-sm font-medium text-zinc-100">{step.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">{step.detail}</p>
              </Card>
            ))}
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="size-4 text-[#c4b5fd]" />
                Staying informed
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-zinc-400">
              <p>
                Use the bell in the top bar for a quick look at unread notifications. Open the
                Notifications page to see your full inbox, mark items as read or remove old items.
              </p>
              <p>
                Mukhbirs receive an alert when a new complaint is assigned to them. Police Officers
                receive an alert when a new FIR is ready for scheduling and when a follow-up reminder
                becomes due.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FolderOpen className="size-4 text-sky-300" />
                Finding a case
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-zinc-400">
              <p>
                Open Complaints to search and filter the cases visible to your role. Select any case
                to see its details, current status, timeline and linked FIR.
              </p>
              <p>
                The dashboard shows recent activity, summary cards and charts so you can spot items
                that need attention at a glance.
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          {faqs.map((faq) => (
            <Card key={faq.title}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">{faq.title}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-xs leading-relaxed text-zinc-400">{faq.detail}</p>
              </CardContent>
            </Card>
          ))}
        </section>

        <Notice tone="neutral" title="Need to switch roles?">
          Your role is linked to your sign-in account. Complainants can create their own account
          from the sign-up page. Mukhbir and Police Officer accounts are issued by the team managing
          your area.
        </Notice>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-4 text-zinc-400" />
              Quick links
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c4b5fd] hover:text-white"
            >
              Open dashboard <ArrowRight className="size-3.5" />
            </Link>
            <span className="text-zinc-700">·</span>
            <Link
              href="/complaints"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c4b5fd] hover:text-white"
            >
              View complaints <ArrowRight className="size-3.5" />
            </Link>
            <span className="text-zinc-700">·</span>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c4b5fd] hover:text-white"
            >
              Update profile <ArrowRight className="size-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </RequireAuth>
  );
}
