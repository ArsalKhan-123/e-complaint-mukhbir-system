import { apiRequest } from "@/lib/api/client";
import type { ComplaintCreatedDto, CreateComplaintRequest } from "@/types/account";

/**
 * Files a complaint for the signed-in Complainant (POST /api/complaints).
 * The API validates the area/category, creates the complaint as `Pending` and
 * routes it to the least-loaded active Mukhbir in the selected area.
 */
export function createComplaint(
  payload: CreateComplaintRequest,
  token: string
): Promise<ComplaintCreatedDto> {
  return apiRequest<ComplaintCreatedDto>("/api/complaints", {
    method: "POST",
    token,
    body: payload,
  });
}
