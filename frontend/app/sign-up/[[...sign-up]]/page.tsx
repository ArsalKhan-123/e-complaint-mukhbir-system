import type { Metadata } from "next";
import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";

export const metadata: Metadata = {
  title: "Complainant sign-up",
  description:
    "Create a complainant account for the E-Complaint & Mukhbir system. Mukhbir and police officer accounts are issued by the administrator.",
};

export default function SignUpPage() {
  return (
    <AuthLayout
      eyebrow="Complainant sign-up"
      title="Create your complainant account."
      description="Sign-up is for complainants only. Create your account and verify your email with the usual one-time code or link. Mukhbir and police officer accounts are created for each area by the administrator."
    >
      <div className="flex justify-center">
        <SignUp />
      </div>
      <div className="mt-5 rounded-2xl border border-amber-400/15 bg-amber-400/[0.04] p-4 text-xs leading-relaxed text-zinc-400">
        <div className="flex gap-2.5">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-300" />
          <div>
            <p className="font-medium text-zinc-200">Mukhbir or police officer?</p>
            <p className="mt-1">
              Do not create a new account here. Use the email and password issued for your area on the
              sign-in page.
            </p>
          </div>
        </div>
        <div className="mt-3 border-t border-white/[0.06] pt-3">
          <Link
            href="/sign-in"
            className="inline-flex items-center gap-1.5 font-medium text-[#c4b5fd] transition-colors hover:text-white"
          >
            Go to sign in
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
