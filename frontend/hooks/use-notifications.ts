"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useClerkToken } from "@/hooks/use-clerk-token";
import {
  deleteNotification,
  fetchNotifications,
  fetchUnreadNotifications,
  markNotificationRead,
} from "@/lib/api/operations";
import type { AppNotification } from "@/types/operations";

export interface NotificationsOverview {
  all: AppNotification[];
  unread: AppNotification[];
}

export function useNotificationsOverview() {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();

  return useQuery<NotificationsOverview>({
    queryKey: ["notifications", "overview"],
    enabled: isLoaded && isSignedIn,
    queryFn: async ({ signal }) => {
      const token = await getAuthToken();
      const [all, unread] = await Promise.all([
        fetchNotifications(token, signal),
        fetchUnreadNotifications(token, signal),
      ]);
      return { all, unread };
    },
    refetchInterval: 20_000,
    retry: 1,
  });
}

export function useUnreadNotifications() {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();

  return useQuery<AppNotification[]>({
    queryKey: ["notifications", "unread"],
    enabled: isLoaded && isSignedIn,
    queryFn: async ({ signal }) => fetchUnreadNotifications(await getAuthToken(), signal),
    staleTime: 15_000,
    refetchInterval: 30_000,
    retry: 0,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const { getAuthToken } = useClerkToken();

  return useMutation<string, Error, number>({
    mutationFn: async (notificationId) => markNotificationRead(notificationId, await getAuthToken()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  const { getAuthToken } = useClerkToken();

  return useMutation<string, Error, number>({
    mutationFn: async (notificationId) => deleteNotification(notificationId, await getAuthToken()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
