import { apiRequest } from "@/lib/api/client";
import type {
  AreaLookupDto,
  CategoryLookupDto,
  UpdateProfileRequest,
  UserProfileDto,
} from "@/types/account";

/** Returns the signed-in user's profile, provisioning a Complainant row on first call. */
export function fetchMe(token: string, signal?: AbortSignal): Promise<UserProfileDto> {
  return apiRequest<UserProfileDto>("/api/me", { token, signal });
}

/** Explicit profile sync (POST /api/me/sync); inserts a Complainant row when missing. */
export function syncMe(token: string, signal?: AbortSignal): Promise<UserProfileDto> {
  return apiRequest<UserProfileDto>("/api/me/sync", { method: "POST", token, signal });
}

export function updateMe(
  payload: UpdateProfileRequest,
  token: string
): Promise<UserProfileDto> {
  return apiRequest<UserProfileDto>("/api/me", { method: "PUT", token, body: payload });
}

export function fetchAreas(token: string, signal?: AbortSignal): Promise<AreaLookupDto[]> {
  return apiRequest<AreaLookupDto[]>("/api/areas", { token, signal });
}

export function fetchCategories(token: string, signal?: AbortSignal): Promise<CategoryLookupDto[]> {
  return apiRequest<CategoryLookupDto[]>("/api/categories", { token, signal });
}
