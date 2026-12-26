"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { BrandMark, Sidebar } from "./sidebar";

export function MobileSidebar({
  open,
  onClose,
  unreadCount,
}: {
  open: boolean;
  onClose: () => void;
  unreadCount: number;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm data-[state=open]:animate-fade-in lg:hidden" />
        <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 flex w-[284px] max-w-[85vw] flex-col border-r border-white/10 bg-[#0c0c0f] shadow-[30px_0_80px_-30px_rgba(0,0,0,0.95)] outline-none data-[state=open]:animate-slide-in-left lg:hidden">
          <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Workspace navigation links
          </DialogPrimitive.Description>
          <div className="absolute right-3 top-4 z-10">
            <DialogPrimitive.Close
              onClick={onClose}
              className="inline-flex size-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              aria-label="Close navigation"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>
          <Sidebar collapsed={false} onNavigate={onClose} unreadCount={unreadCount} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function MobileBrand() {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark className="size-8 rounded-[10px]" />
      <span className="text-sm font-semibold tracking-tight text-zinc-50">E-Complaint</span>
    </span>
  );
}
