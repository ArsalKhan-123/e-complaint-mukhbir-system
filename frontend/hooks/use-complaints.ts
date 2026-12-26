"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useClerkToken } from "@/hooks/use-clerk-token";
import { createComplaint } from "@/lib/api/complaints";
import type { ComplaintCreatedDto, CreateComplaintRequest } from "@/types/account";

export function useCreateComplaint() {
  const queryClient = useQueryClient();
  const { getAuthToken } = useClerkToken();

  return useMutation<ComplaintCreatedDto, Error, CreateComplaintRequest>({
    mutationFn: async (payload) => createComplaint(payload, await getAuthToken()),
    onSuccess: async () => {
      // A new complaint changes history, summary cards, charts and the mukhbir queue.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["member4"] }),
        queryClient.invalidateQueries({ queryKey: ["mukhbir"] }),
      ]);
    },
  });
}
