"use client";

import Link from "next/link";
import { useAuth, UserButton } from "@clerk/nextjs";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function UserControl() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return <Skeleton className="size-9 rounded-full" />;
  }

  if (!isSignedIn) {
    return (
      <Button asChild variant="secondary" size="sm">
        <Link href="/sign-in">
          <LogIn className="size-3.5" />
          Sign in
        </Link>
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <div className="hidden text-right xl:block">
        <p className="text-[11px] font-medium leading-tight text-zinc-200">Clerk session</p>
        <p className="text-[10px] leading-tight text-emerald-300/90">Authenticated</p>
      </div>
      <UserButton
        appearance={{
          elements: {
            avatarBox: "size-8 ring-1 ring-white/10",
          },
        }}
      />
    </div>
  );
}
