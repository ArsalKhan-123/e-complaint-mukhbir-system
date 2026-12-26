import type { Metadata } from "next";
import { NotificationsView } from "@/components/notifications/notifications-view";
import { RequireAuth } from "@/components/shared/require-auth";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Read, mark and delete notifications delivered to your account.",
};

export default function NotificationsPage() {
  return (
    <RequireAuth>
      <NotificationsView />
    </RequireAuth>
  );
}
