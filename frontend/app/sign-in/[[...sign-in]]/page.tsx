import type { Metadata } from "next";
import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to your role-based E-Complaint & Mukhbir workspace as a complainant, area Mukhbir or police officer.",
};

export default function SignInPage() {
  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Sign in to your workspace."
      description="Complainants, area Mukhbirs and police officers all sign in here with their email and password. Mukhbir and police officer credentials are issued for each area by the administrator."
    >
      <div className="flex justify-center">
        <SignIn />
      </div>
      <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 text-xs leading-relaxed text-zinc-400">
        <div className="flex gap-2.5">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-400" />
          <div>
            <p className="font-medium text-zinc-200">Mukhbir or police officer?</p>
            <p className="mt-1">
              Use the official email and password issued for your area. Only complainants can create a
              new account.
            </p>
          </div>
        </div>
        <div className="mt-3 border-t border-white/[0.06] pt-3">
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-1.5 font-medium text-[#c4b5fd] transition-colors hover:text-white"
          >
            Create a complainant account
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
