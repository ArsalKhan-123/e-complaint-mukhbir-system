export type UserRole = "Complainant" | "Mukhbir" | "PoliceOfficer" | string;

/** Matches `UserProfileDto` from GET /api/me and PUT /api/me. */
export interface UserProfileDto {
  userId: number;
  clerkUserId: string;
  fullName: string;
  cnic: string | null;
  phone: string | null;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  areaId: number | null;
  areaName: string | null;
  stationName: string | null;
  stationAddress: string | null;
  officerId: number | null;
  badgeNumber: string | null;
  rank: string | null;
}

/**
 * `null` leaves a value unchanged, an empty string clears it and `areaId` is
 * only applied by the API for Complainant accounts.
 */
export interface UpdateProfileRequest {
  cnic?: string | null;
  phone?: string | null;
  areaId?: number | null;
}

/** Matches `AreaLookupDto` from GET /api/areas. */
export interface AreaLookupDto {
  areaId: number;
  areaName: string;
  stationName: string;
  stationAddress: string;
}

/** Matches `CategoryLookupDto` from GET /api/categories. */
export interface CategoryLookupDto {
  categoryId: number;
  categoryName: string;
  severityLevel: string;
}

/** Matches `CreateComplaintRequest` for POST /api/complaints. */
export interface CreateComplaintRequest {
  areaId: number;
  categoryId: number;
  incidentDateTime: string;
  landmark?: string | null;
  chatSummary?: string | null;
}

/** Matches `ComplaintCreatedDto` returned by POST /api/complaints (HTTP 201). */
export interface ComplaintCreatedDto {
  complaintId: number;
  status: string;
  notificationId: number | null;
  assignedMukhbirUserId: number | null;
  assignedMukhbirName: string | null;
  areaName: string;
  categoryName: string;
  incidentDateTime: string;
  createdAt: string;
}
