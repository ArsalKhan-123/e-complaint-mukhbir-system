export type ResponseStatus = "Pending" | "Verified" | "Rejected" | "Flagged" | string;

export interface MukhbirNotification {
  notificationId: number;
  complaintId: number;
  mukhbirUserId: number;
  responseStatus: ResponseStatus;
  remarks: string | null;
  respondedAt: string | null;
  createdAt: string | null;
  landmark: string | null;
  chatSummary: string | null;
  incidentDateTime: string | null;
  areaName: string | null;
  firNumber: string | null;
}

export interface FirRecord {
  firId: number;
  firNumber: string;
  complaintId: number;
  verifiedByMukhbirId: number;
  stationInstruction: string | null;
  registeredAt: string;
}

/**
 * The authenticated Mukhbir identity always comes from the Clerk token.
 * `mukhbirUserId` is accepted only as a legacy field by the API and is omitted here.
 */
export interface MukhbirVerifyPayload {
  notificationId: number;
  responseStatus: "Verified" | "Rejected";
  remarks: string;
}

export interface MukhbirVerifyResponse {
  success: boolean;
  message: string;
  fir: FirRecord | null;
}

export interface TamperLockResponse {
  blockedByTrigger: boolean;
  message: string;
}

export interface CaseSchedule {
  scheduleId: number;
  firId: number;
  assignedOfficerId: number;
  scheduleDateTime: string;
  type: string;
  status: "Pending" | "Completed" | string;
}

/**
 * `assignedOfficerId` is optional in the API and only accepted when it matches
 * the authenticated officer. The frontend omits it so the server assigns the
 * signed-in officer.
 */
export interface CreateSchedulePayload {
  firId: number;
  scheduleDateTime: string;
  type: string;
}

/**
 * `userId` is ignored by the API; reminders belong to the authenticated officer.
 */
export interface CreateReminderPayload {
  scheduleId: number;
  nextReminderAt: string;
}

export interface ReminderItem {
  reminderId: number;
  userId: number;
  scheduleId: number;
  nextReminderAt: string;
  reminderIntervalHours: number;
  status: "Active" | "Completed" | string;
}

export interface AppNotification {
  notificationId: number;
  reminderId: number | null;
  message: string;
  createdAt: string;
  isRead: boolean;
}
