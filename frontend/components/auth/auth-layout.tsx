import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/layout/sidebar";

const highlights = [
  "Follow complaints and updates in one clear timeline.",
  "Record verification decisions with the reason behind them.",
  "Keep schedules, reminders and follow-ups on track.",
];

export function AuthLayout({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#09090b] text-zinc-100">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 surface-grid opacity-70" />
        <div className="absolute -top-48 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(124,92,255,0.24),transparent)] blur-2xl" />
        <div className="absolute bottom-[-20%] right-[-8%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(56,189,248,0.10),transparent)] blur-2xl" />
      </div>

      <div className="mx-auto grid min-h-dvh max-w-7xl lg:grid-cols-[1fr_1fr]">
        <div className="hidden flex-col justify-between border-r border-white/[0.06] p-10 lg:flex xl:p-14">
          <Link
            href="/"
            className="flex w-fit items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-zinc-50">E-Complaint</span>
              <span className="block text-[11px] text-zinc-500">&amp; Mukhbir System</span>
            </span>
          </Link>

          <div className="max-w-lg">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#7c5cff]/25 bg-[#7c5cff]/[0.08] px-3 py-1.5 text-xs font-medium text-[#c4b5fd]">
              <Sparkles className="size-3.5" />
              {eyebrow}
            </div>
            <h2 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-zinc-50">
              {title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400 sm:text-base">{description}</p>

            <ul className="mt-8 space-y-3">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-zinc-300">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-[#7c5cff]/30 bg-[#7c5cff]/10">
                    <ShieldCheck className="size-3 text-[#c4b5fd]" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs leading-relaxed text-zinc-600">
            New complainants can create an account. Mukhbir and police officer accounts are issued by
            the administrator for each area.
          </p>
        </div>

        <div className="flex flex-col items-center justify-center px-5 py-12 sm:px-10">
          <Link
            href="/"
            className="mb-8 flex items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60 lg:hidden"
          >
            <BrandMark />
            <span className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-zinc-50">E-Complaint</span>
              <span className="block text-[11px] text-zinc-500">&amp; Mukhbir System</span>
            </span>
          </Link>
          <div className="w-full max-w-md">{children}</div>
          <p className="mt-8 text-center text-xs text-zinc-600">
            <Link href="/" className="transition-colors hover:text-zinc-300">
              ← Back to home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
