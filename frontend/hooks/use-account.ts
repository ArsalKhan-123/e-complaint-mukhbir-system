"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useClerkToken } from "@/hooks/use-clerk-token";
import { fetchAreas, fetchCategories, syncMe, updateMe } from "@/lib/api/account";
import type {
  AreaLookupDto,
  CategoryLookupDto,
  UpdateProfileRequest,
  UserProfileDto,
} from "@/types/account";

export function meQueryKey(userId: string | null) {
  return ["account", "me", userId ?? "signed-out"] as const;
}

export function useMe() {
  const { isLoaded, isSignedIn, userId, getAuthToken } = useClerkToken();

  return useQuery<UserProfileDto>({
    queryKey: meQueryKey(userId),
    enabled: isLoaded && isSignedIn && Boolean(userId),
    queryFn: async ({ signal }) => syncMe(await getAuthToken(), signal),
    staleTime: 0,
    retry: 1,
  });
}

export function useAreas() {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();

  return useQuery<AreaLookupDto[]>({
    queryKey: ["account", "areas"],
    enabled: isLoaded && isSignedIn,
    queryFn: async ({ signal }) => fetchAreas(await getAuthToken(), signal),
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

export function useCategories() {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();

  return useQuery<CategoryLookupDto[]>({
    queryKey: ["account", "categories"],
    enabled: isLoaded && isSignedIn,
    queryFn: async ({ signal }) => fetchCategories(await getAuthToken(), signal),
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { getAuthToken, userId } = useClerkToken();

  return useMutation<UserProfileDto, Error, UpdateProfileRequest>({
    mutationFn: async (payload) => updateMe(payload, await getAuthToken()),
    onSuccess: async (profile) => {
      queryClient.setQueryData(meQueryKey(userId), profile);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["account", "me"] }),
        queryClient.invalidateQueries({ queryKey: ["member4"] }),
      ]);
    },
  });
}
