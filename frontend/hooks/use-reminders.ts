"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useClerkToken } from "@/hooks/use-clerk-token";
import {
  completeReminder,
  createReminder,
  fetchActiveReminders,
  fetchReminders,
} from "@/lib/api/operations";
import type { CreateReminderPayload, ReminderItem } from "@/types/operations";

export interface RemindersOverview {
  all: ReminderItem[];
  active: ReminderItem[];
}

export function useRemindersOverview() {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();

  return useQuery<RemindersOverview>({
    queryKey: ["reminders", "overview"],
    enabled: isLoaded && isSignedIn,
    queryFn: async ({ signal }) => {
      const token = await getAuthToken();
      const [all, active] = await Promise.all([
        fetchReminders(token, signal),
        fetchActiveReminders(token, signal),
      ]);
      return { all, active };
    },
    retry: 1,
  });
}

export function useCreateReminder() {
  const queryClient = useQueryClient();
  const { getAuthToken } = useClerkToken();

  return useMutation<string, Error, CreateReminderPayload>({
    mutationFn: async (payload) => createReminder(payload, await getAuthToken()),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["reminders"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications"] }),
        queryClient.invalidateQueries({ queryKey: ["member4"] }),
      ]);
    },
  });
}

export function useCompleteReminder() {
  const queryClient = useQueryClient();
  const { getAuthToken } = useClerkToken();

  return useMutation<string, Error, number>({
    mutationFn: async (reminderId) => completeReminder(reminderId, await getAuthToken()),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["reminders"] }),
        queryClient.invalidateQueries({ queryKey: ["member4"] }),
      ]);
    },
  });
}
