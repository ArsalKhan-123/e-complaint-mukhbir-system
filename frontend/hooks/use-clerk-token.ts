"use client";

import { useCallback } from "react";
import { useAuth } from "@clerk/nextjs";
import { ApiError } from "@/lib/api/client";

/**
 * Shared Clerk session helpers for authenticated API calls.
 * Every backend controller requires a bearer token, so hooks resolve one
 * before calling the ASP.NET API and stay idle while signed out.
 */
export function useClerkToken() {
  const { isLoaded, isSignedIn, getToken, userId } = useAuth();

  const getAuthToken = useCallback(async (): Promise<string> => {
    const token = await getToken();
    if (!token) {
      throw new ApiError("No active Clerk session token is available.", 401);
    }
    return token;
  }, [getToken]);

  return {
    isLoaded,
    isSignedIn: Boolean(isSignedIn),
    userId: userId ?? null,
    getAuthToken,
  };
}
