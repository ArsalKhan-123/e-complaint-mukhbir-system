"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useClerkToken } from "@/hooks/use-clerk-token";
import {
  fetchMyMukhbirNotifications,
  runTamperLockDiagnostic,
  verifyMukhbir,
} from "@/lib/api/operations";
import type { MukhbirVerifyPayload, MukhbirVerifyResponse } from "@/types/operations";

/** Own verification queue for the signed-in Mukhbir (API resolves identity from token). */
export function useMyMukhbirNotifications(options: { enabled?: boolean } = {}) {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();

  return useQuery({
    queryKey: ["mukhbir", "notifications", "me"],
    enabled: isLoaded && isSignedIn && (options.enabled ?? true),
    queryFn: async ({ signal }) => fetchMyMukhbirNotifications(await getAuthToken(), signal),
    refetchInterval: 20_000,
    retry: 1,
  });
}

export function useVerifyMukhbir() {
  const queryClient = useQueryClient();
  const { getAuthToken } = useClerkToken();

  return useMutation<MukhbirVerifyResponse, Error, MukhbirVerifyPayload>({
    mutationFn: async (payload) => verifyMukhbir(payload, await getAuthToken()),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["mukhbir"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications"] }),
        queryClient.invalidateQueries({ queryKey: ["member4"] }),
      ]);
    },
  });
}

export function useTamperLockDiagnostic() {
  const { getAuthToken } = useClerkToken();

  return useMutation({
    mutationFn: async (complaintId: number) =>
      runTamperLockDiagnostic(complaintId, await getAuthToken()),
  });
}
