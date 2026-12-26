import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#09090b] px-6 text-center text-zinc-100">
      <div className="flex size-14 items-center justify-center rounded-2xl border border-[#7c5cff]/30 bg-[#7c5cff]/10 text-[#c4b5fd]">
        <Compass className="size-6" />
      </div>
      <p className="mt-6 font-mono text-xs tracking-[0.2em] text-zinc-500">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50">Page not found</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        The page you requested does not exist in this workspace. Check the address or return to the
        overview.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.07]"
      >
        <ArrowLeft className="size-4" />
        Back to overview
      </Link>
    </div>
  );
}
