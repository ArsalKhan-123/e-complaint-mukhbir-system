"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/hooks/use-account";
import { useClerkToken } from "@/hooks/use-clerk-token";

/**
 * Calls POST /api/me/sync once per active Clerk session/user so a new account
 * gets its Complainant row in dbo.Users on sign-up or login. Existing rows are
 * returned unchanged by the backend.
 */
export function SessionSync() {
  const { isLoaded, isSignedIn, userId } = useClerkToken();
  const queryClient = useQueryClient();
  useMe();

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      queryClient.removeQueries({ queryKey: ["account", "me"] });
      queryClient.removeQueries({ queryKey: ["member4"] });
    }
  }, [isLoaded, isSignedIn, queryClient]);

  useEffect(() => {
    if (!isSignedIn || !userId) return;
    queryClient.removeQueries({ queryKey: ["member4"] });
  }, [isSignedIn, userId, queryClient]);

  return null;
}
