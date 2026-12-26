import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div
      className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-zinc-500"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="size-5 animate-spin text-[#c4b5fd]" />
      <p className="text-xs">Loading workspace…</p>
    </div>
  );
}
