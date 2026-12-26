"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useClerkToken } from "@/hooks/use-clerk-token";
import { fetchAreas, fetchCategories, fetchMe, updateMe } from "@/lib/api/account";
import type {
  AreaLookupDto,
  CategoryLookupDto,
  UpdateProfileRequest,
  UserProfileDto,
} from "@/types/account";

export function useMe() {
  const { isLoaded, isSignedIn, getAuthToken } = useClerkToken();

  return useQuery<UserProfileDto>({
    queryKey: ["account", "me"],
    enabled: isLoaded && isSignedIn,
    queryFn: async ({ signal }) => fetchMe(await getAuthToken(), signal),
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
  const { getAuthToken } = useClerkToken();

  return useMutation<UserProfileDto, Error, UpdateProfileRequest>({
    mutationFn: async (payload) => updateMe(payload, await getAuthToken()),
    onSuccess: async (profile) => {
      queryClient.setQueryData(["account", "me"], profile);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["account", "me"] }),
        queryClient.invalidateQueries({ queryKey: ["member4"] }),
      ]);
    },
  });
}
