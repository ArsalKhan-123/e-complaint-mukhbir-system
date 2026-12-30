"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useClerkToken } from "@/hooks/use-clerk-token";
import {
  completeCaseSchedules,
  completeSchedule,
  createSchedule,
  fetchSchedules,
} from "@/lib/api/operations";
import type { CreateSchedulePayload } from "@/types/operations";

export function useSchedules() {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();

  return useQuery({
    queryKey: ["schedules"],
    enabled: isLoaded && isSignedIn,
    queryFn: async ({ signal }) => fetchSchedules(await getAuthToken(), signal),
    refetchInterval: 20_000,
    retry: 1,
  });
}

export function useCreateSchedule() {
  const queryClient = useQueryClient();
  const { getAuthToken } = useClerkToken();

  return useMutation<string, Error, CreateSchedulePayload>({
    mutationFn: async (payload) => createSchedule(payload, await getAuthToken()),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["schedules"] }),
        queryClient.invalidateQueries({ queryKey: ["member4"] }),
      ]);
    },
  });
}

export function useCompleteSchedule() {
  const queryClient = useQueryClient();
  const { getAuthToken } = useClerkToken();

  return useMutation<string, Error, number>({
    mutationFn: async (scheduleId) => completeSchedule(scheduleId, await getAuthToken()),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["schedules"] }),
        queryClient.invalidateQueries({ queryKey: ["reminders"] }),
        queryClient.invalidateQueries({ queryKey: ["member4"] }),
      ]);
    },
  });
}

export function useCompleteCaseSchedules() {
  const queryClient = useQueryClient();
  const { getAuthToken } = useClerkToken();

  return useMutation<string, Error, number>({
    mutationFn: async (firId) => completeCaseSchedules(firId, await getAuthToken()),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["schedules"] }),
        queryClient.invalidateQueries({ queryKey: ["reminders"] }),
        queryClient.invalidateQueries({ queryKey: ["member4"] }),
      ]);
    },
  });
}
