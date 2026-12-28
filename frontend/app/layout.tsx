import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { Providers } from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const clerkAppearance = {
  variables: {
    colorPrimary: "#7c5cff",
    colorBackground: "#111114",
    colorInputBackground: "#0d0d11",
    colorInputText: "#fafafa",
    colorText: "#fafafa",
    colorTextSecondary: "#a1a1aa",
    colorNeutral: "#fafafa",
    colorDanger: "#f87171",
    colorSuccess: "#34d399",
    borderRadius: "0.75rem",
    fontFamily: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif",
  },
  elements: {
    card: "bg-[#111114] border border-white/10 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.95)]",
    headerTitle: "text-zinc-50",
    headerSubtitle: "text-zinc-400",
    socialButtonsBlockButton: "border-white/10 bg-white/[0.04] text-zinc-100 hover:bg-white/[0.07]",
    formButtonPrimary: "bg-[#7c5cff] hover:bg-[#8b6eff] text-white shadow-none",
    footerActionLink: "text-[#a78bfa] hover:text-[#c4b5fd]",
    formFieldInput: "bg-[#0d0d11] border-white/10 text-zinc-100",
    dividerLine: "bg-white/10",
    dividerText: "text-zinc-500",
  },
};

export const metadata: Metadata = {
  title: {
    default: "E-Complaint & Mukhbir — Complaint Tracking & Case Follow-up",
    template: "%s · E-Complaint & Mukhbir",
  },
  description:
    "One secure workspace for complainants, area Mukhbirs and police officers — track complaints, review verification decisions and follow every case through resolution.",
  applicationName: "E-Complaint & Mukhbir",
  keywords: ["complaint management", "Mukhbir", "FIR", "case schedule", "police dashboard"],
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/sign-in"
      appearance={clerkAppearance}
    >
      <html
        lang="en"
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      >
        <body className="min-h-full">
          <Providers>{children}</Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}
