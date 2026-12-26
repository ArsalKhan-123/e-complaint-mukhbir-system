"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { motion } from "motion/react";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  FolderOpen,
  KeyRound,
  Shield,
  ShieldCheck,
  Sparkles,
  UserPlus,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { BrandMark } from "@/components/layout/sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "#features", label: "Features" },
  { href: "#roles", label: "Who it's for" },
  { href: "#access", label: "Access" },
];

const lifecycle: Array<{
  step: string;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: string;
}> = [
  {
    step: "01",
    title: "Complaint recorded",
    description:
      "Incident details, location and evidence information are kept together in one record.",
    icon: FileText,
    tone: "text-violet-300 border-violet-400/25 bg-violet-400/10",
  },
  {
    step: "02",
    title: "Area Mukhbir review",
    description:
      "An area Mukhbir reads the complaint and records the reason for their decision.",
    icon: ShieldCheck,
    tone: "text-sky-300 border-sky-400/25 bg-sky-400/10",
  },
  {
    step: "03",
    title: "FIR registered",
    description:
      "When a complaint is verified, an FIR number and station instructions are issued.",
    icon: ClipboardList,
    tone: "text-emerald-300 border-emerald-400/25 bg-emerald-400/10",
  },
  {
    step: "04",
    title: "Case scheduled",
    description:
      "The officer plans an inquiry or follow-up visit for a case at their station with a clear date and time.",
    icon: CalendarClock,
    tone: "text-amber-300 border-amber-400/25 bg-amber-400/10",
  },
  {
    step: "05",
    title: "Follow-ups completed",
    description:
      "Reminders help the team finish every step and close the loop on each case.",
    icon: BellRing,
    tone: "text-fuchsia-300 border-fuchsia-400/25 bg-fuchsia-400/10",
  },
];

const features: Array<{
  icon: LucideIcon;
  title: string;
  description: string;
}> = [
  {
    icon: BarChart3,
    title: "Dashboards for every role",
    description:
      "See a clear summary of complaints, decisions and case progress, tailored to what your role needs to know.",
  },
  {
    icon: FolderOpen,
    title: "Complaint history & timelines",
    description:
      "Find complaints you have access to and follow every update in order, from first report to final outcome.",
  },
  {
    icon: ShieldCheck,
    title: "Mukhbir verification",
    description:
      "Review area complaints with full context, record a clear reason and issue an FIR when a complaint is verified.",
  },
  {
    icon: CalendarClock,
    title: "Case scheduling",
    description:
      "Plan inquiry steps and follow-up visits for cases at your station with dates, reminders and a completion status.",
  },
  {
    icon: BellRing,
    title: "Follow-up reminders",
    description:
      "Keep upcoming actions visible and mark them complete as the work gets done.",
  },
  {
    icon: ClipboardList,
    title: "Notifications & updates",
    description:
      "Stay informed with unread updates in the top bar and a simple notification inbox.",
  },
];

const roles: Array<{
  icon: LucideIcon;
  name: string;
  access: string;
  accessTone: "success" | "info" | "secondary";
  summary: string;
  capabilities: string[];
  accent: string;
}> = [
  {
    icon: UserRound,
    name: "Complainant",
    access: "Self sign-up + sign in",
    accessTone: "success",
    summary: "File complaints, follow the ones linked to your account and see every step clearly.",
    capabilities: [
      "Create your own account and sign in securely",
      "File a complaint with your area, category and incident details",
      "See your complaints and their current status",
      "Follow updates in one clear timeline",
    ],
    accent: "from-sky-500/15 to-transparent border-sky-400/20",
  },
  {
    icon: Shield,
    name: "Mukhbir",
    access: "Assigned login only",
    accessTone: "info",
    summary: "Review complaints for your area and make decisions that are recorded clearly.",
    capabilities: [
      "Use the account issued for your area",
      "Review complaints routed to your area",
      "Record verified or rejected decisions with mandatory remarks",
      "See the FIR details created when a complaint is verified",
    ],
    accent: "from-violet-500/15 to-transparent border-violet-400/20",
  },
  {
    icon: Building2,
    name: "Police Officer",
    access: "Assigned login only",
    accessTone: "secondary",
    summary: "Keep assigned cases, schedules and follow-ups on track.",
    capabilities: [
      "Use the account issued for your station or area",
      "Create and complete inquiry schedules for cases at your station",
      "See station and overall performance at a glance",
      "Stay on top of your own upcoming reminders and notifications",
    ],
    accent: "from-emerald-500/15 to-transparent border-emerald-400/20",
  },
];

const accessPaths = [
  {
    icon: UserPlus,
    badge: "For complainants",
    tone: "success" as const,
    title: "Create an account and sign in",
    description:
      "New complainants can register themselves and verify their email as usual.",
    cardClass: "border-emerald-400/15 bg-emerald-400/[0.035]",
    iconClass: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    steps: [
      "Create your complainant account.",
      "Verify your email using the one-time code or link.",
      "Sign in to file a complaint and follow your dashboard, complaints and timeline.",
    ],
  },
  {
    icon: KeyRound,
    badge: "For Mukhbir & police officers",
    tone: "info" as const,
    title: "Sign in with your assigned account",
    description:
      "Accounts are created ahead of time for each area. There is no self sign-up for these roles.",
    cardClass: "border-[#7c5cff]/20 bg-[#7c5cff]/[0.045]",
    iconClass: "border-[#7c5cff]/30 bg-[#7c5cff]/10 text-[#c4b5fd]",
    steps: [
      "Receive your official email and password for your area from the administrator.",
      "Sign in with those credentials.",
      "Complete the usual verification step if prompted.",
    ],
  },
];

export function LandingPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const authenticated = isLoaded && isSignedIn;
  const primaryHref = authenticated ? "/dashboard" : "/sign-in";

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#09090b] text-zinc-100">
      {/* Ambient background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 surface-grid opacity-80" />
        <div className="absolute -top-40 left-1/2 h-[560px] w-[980px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(124,92,255,0.24),rgba(124,92,255,0.06),transparent)] blur-2xl" />
        <div className="absolute right-[-10%] top-[35%] h-[440px] w-[440px] rounded-full bg-[radial-gradient(closest-side,rgba(56,189,248,0.12),transparent)] blur-2xl" />
        <div className="absolute bottom-[-20%] left-[-10%] h-[460px] w-[460px] rounded-full bg-[radial-gradient(closest-side,rgba(124,92,255,0.10),transparent)] blur-2xl" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#09090b]/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            aria-label="E-Complaint & Mukhbir System home"
            className="flex items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-zinc-50">E-Complaint</span>
              <span className="block text-[11px] text-zinc-500">&amp; Mukhbir System</span>
            </span>
          </Link>

          <nav aria-label="Landing navigation" className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-sm text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {authenticated ? (
              <Button asChild size="sm">
                <Link href="/dashboard">
                  Open dashboard
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Link href="/sign-up">Complainant sign-up</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/sign-in">
                    Sign in
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="min-w-0"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#7c5cff]/25 bg-[#7c5cff]/[0.08] px-3 py-1.5 text-xs font-medium text-[#c4b5fd]">
            <Sparkles className="size-3.5" />
            A simpler way to follow every complaint
          </div>

          <h1 className="mt-6 text-[38px] font-semibold leading-[1.05] tracking-[-0.035em] text-zinc-50 sm:text-5xl xl:text-[64px]">
            Every complaint,
            <br />
            traced from report
            <br />
            to{" "}
            <span className="bg-gradient-to-r from-[#c4b5fd] via-[#a78bfa] to-[#60a5fa] bg-clip-text text-transparent">
              resolution.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            One secure workspace for complainants, area Mukhbirs and police officers — track
            complaints, verify decisions and keep every case moving.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 px-6 text-sm">
              <Link href={primaryHref}>
                {authenticated ? "Go to your dashboard" : "Sign in to your workspace"}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="h-12 px-6 text-sm">
              <a href="#features">Explore features</a>
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-400" />
              Role-based access
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-400" />
              Clear status tracking
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-400" />
              Complete decision trail
            </span>
          </div>
        </motion.div>

        {/* Lifecycle panel */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="relative min-w-0"
        >
          <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-[36px] bg-gradient-to-br from-[#7c5cff]/20 via-transparent to-sky-500/10 blur-2xl" />
          <div className="glass-panel relative overflow-hidden rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
              <div>
                <p className="text-sm font-semibold text-zinc-100">How a complaint moves forward</p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  A clear path from first report to final follow-up
                </p>
              </div>
              <Badge variant="secondary">5 clear steps</Badge>
            </div>

            <ol className="mt-5 space-y-1">
              {lifecycle.map((item, index) => (
                <li key={item.step} className="relative flex gap-3.5 pb-4 last:pb-0">
                  {index < lifecycle.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-[17px] top-9 h-[calc(100%-28px)] w-px bg-gradient-to-b from-white/15 to-white/[0.03]"
                    />
                  ) : null}
                  <span
                    className={cn(
                      "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-xl border",
                      item.tone
                    )}
                  >
                    <item.icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-sm font-medium text-zinc-100">{item.title}</p>
                      <span className="shrink-0 font-mono text-[10px] text-zinc-600">{item.step}</span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">{item.description}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-black/20 px-3.5 py-3 text-xs leading-relaxed text-zinc-400">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />
              Every decision and status change stays visible in one shared history.
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-24 border-t border-white/[0.06] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a78bfa]">Features</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-zinc-50 sm:text-4xl">
              Everything needed to keep a complaint moving.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400 sm:text-base">
              From the first record to the final follow-up, everyone sees the information they need —
              and only what their role allows.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {features.map((feature, index) => (
              <motion.article
                key={feature.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.25), ease: [0.16, 1, 0.3, 1] }}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111114]/80 p-6 transition-colors hover:border-[#7c5cff]/30"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-[#7c5cff]/[0.08] blur-2xl transition-opacity group-hover:opacity-100 sm:opacity-0"
                />
                <div className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.02] text-[#c4b5fd] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <feature.icon className="size-[18px]" />
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-zinc-50">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{feature.description}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="scroll-mt-24 border-t border-white/[0.06] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a78bfa]">Who it&apos;s for</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-zinc-50 sm:text-4xl">
              One system. A clear view for every role.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400 sm:text-base">
              Each person sees only what they need. Access follows the role and area assigned by the
              administrator.
            </p>
          </div>

          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {roles.map((role, index) => (
              <motion.article
                key={role.name}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: index * 0.07, ease: [0.16, 1, 0.3, 1] }}
                className={cn(
                  "relative overflow-hidden rounded-2xl border bg-gradient-to-b p-6",
                  role.accent
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl border border-white/10 bg-black/25 text-zinc-100">
                    <role.icon className="size-5" />
                  </span>
                  <Badge variant={role.accessTone}>{role.access}</Badge>
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-tight text-zinc-50">{role.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{role.summary}</p>
                <ul className="mt-5 space-y-2.5 border-t border-white/[0.07] pt-5">
                  {role.capabilities.map((capability) => (
                    <li key={capability} className="flex gap-2.5 text-sm text-zinc-300">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                      <span className="leading-relaxed">{capability}</span>
                    </li>
                  ))}
                </ul>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Access */}
      <section id="access" className="scroll-mt-24 border-t border-white/[0.06] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 lg:p-10">
            <div className="max-w-3xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a78bfa]">
                Getting started
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-zinc-50 sm:text-4xl">
                Simple, secure access for every role.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-zinc-400 sm:text-base">
                Complainants can create their own account. Mukhbir and police officer accounts are set
                up for each area by the administrator — those users only need to sign in.
              </p>
            </div>

            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              {accessPaths.map((path) => (
                <div
                  key={path.title}
                  className={cn("min-w-0 rounded-2xl border p-5 sm:p-6", path.cardClass)}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span
                      className={cn(
                        "flex size-10 items-center justify-center rounded-xl border",
                        path.iconClass
                      )}
                    >
                      <path.icon className="size-[18px]" />
                    </span>
                    <Badge variant={path.tone}>{path.badge}</Badge>
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-tight text-zinc-50">
                    {path.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{path.description}</p>
                  <ol className="mt-5 space-y-3">
                    {path.steps.map((step, index) => (
                      <li key={step} className="flex gap-3 text-sm leading-relaxed text-zinc-300">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/25 font-mono text-[10px] text-zinc-400">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-black/20 px-4 py-3 text-xs leading-relaxed text-zinc-400">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-400" />
              Email verification with a one-time code or link stays the same for every account.
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-white/[0.06] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-[#7c5cff]/25 bg-gradient-to-br from-[#7c5cff]/[0.16] via-[#111114] to-[#0d0d11] px-6 py-12 text-center sm:px-12 sm:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 h-64 w-[640px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(124,92,255,0.35),transparent)] blur-2xl"
            />
            <ShieldCheck className="mx-auto size-9 text-[#c4b5fd]" />
            <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-zinc-50 sm:text-4xl">
              Ready to follow every complaint through to resolution?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
              Sign in to your workspace. New complainants can create an account, while Mukhbir and
              police officers use the credentials issued for their area.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-11 px-6">
                <Link href={primaryHref}>
                  {authenticated ? "Open dashboard" : "Sign in to your workspace"}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              {!authenticated ? (
                <Button asChild size="lg" variant="secondary" className="h-11 px-6">
                  <Link href="/sign-up">Create complainant account</Link>
                </Button>
              ) : null}
            </div>
            {!authenticated ? (
              <p className="mt-4 text-xs leading-relaxed text-zinc-500">
                Mukhbir and police officers: sign in with the account issued for your area.
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-2.5">
            <BrandMark className="size-7 rounded-lg" />
            <span>E-Complaint &amp; Mukhbir System</span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href={authenticated ? "/dashboard" : "/sign-in"} className="transition-colors hover:text-zinc-300">
              {authenticated ? "Workspace" : "Sign in"}
            </Link>
            {!authenticated ? (
              <Link href="/sign-up" className="transition-colors hover:text-zinc-300">
                Complainant sign-up
              </Link>
            ) : null}
            <Link href="/docs" className="transition-colors hover:text-zinc-300">
              Help &amp; technical docs
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
