import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

export const metadata: Metadata = {
  title: "Every complaint, traced to resolution",
  description:
    "One secure workspace for complainants, area Mukhbirs and police officers — track complaints, review verification decisions and follow every case through resolution.",
};

export default function HomePage() {
  return <LandingPage />;
}
