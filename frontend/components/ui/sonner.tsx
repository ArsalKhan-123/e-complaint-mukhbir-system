"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      theme="dark"
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "!rounded-xl !border !border-white/10 !bg-[#16161b] !text-zinc-100 !shadow-[0_24px_70px_-24px_rgba(0,0,0,0.95)]",
          title: "!text-sm !font-medium",
          description: "!text-xs !text-zinc-400",
          actionButton: "!rounded-lg !bg-[#7c5cff] !text-white",
          cancelButton: "!rounded-lg !bg-white/10 !text-zinc-200",
          closeButton: "!border-white/10 !bg-[#16161b] !text-zinc-400",
        },
      }}
    />
  );
}
