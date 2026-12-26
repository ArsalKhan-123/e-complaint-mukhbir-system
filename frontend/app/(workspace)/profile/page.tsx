import type { Metadata } from "next";
import { ProfileView } from "@/components/account/profile-view";
import { RequireAuth } from "@/components/shared/require-auth";

export const metadata: Metadata = {
  title: "My profile",
  description: "View and update your CNIC, phone number and complainant area.",
};

export default function ProfilePage() {
  return (
    <RequireAuth>
      <ProfileView />
    </RequireAuth>
  );
}
