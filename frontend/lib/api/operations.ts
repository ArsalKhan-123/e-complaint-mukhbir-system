import { apiRequest } from "@/lib/api/client";
import type {
  AppNotification,
  CaseSchedule,
  CreateReminderPayload,
  CreateSchedulePayload,
  MukhbirNotification,
  MukhbirVerifyPayload,
  MukhbirVerifyResponse,
  ReminderItem,
  TamperLockResponse,
} from "@/types/operations";

/* -------------------------------------------------------------------------- */
/* Mukhbir verification (identity always resolved from the Clerk token)       */
/* -------------------------------------------------------------------------- */

/** Returns the authenticated Mukhbir's own alert queue and decision history. */
export function fetchMyMukhbirNotifications(
  token: string,
  signal?: AbortSignal
): Promise<MukhbirNotification[]> {
  return apiRequest<MukhbirNotification[]>("/api/mukhbir/notifications", { token, signal });
}

export function verifyMukhbir(
  payload: MukhbirVerifyPayload,
  token: string
): Promise<MukhbirVerifyResponse> {
  return apiRequest<MukhbirVerifyResponse>("/api/mukhbir/verify", {
    method: "POST",
    token,
    body: payload,
  });
}

export function runTamperLockDiagnostic(
  complaintId: number,
  token: string
): Promise<TamperLockResponse> {
  return apiRequest<TamperLockResponse>(
    `/api/mukhbir/test-tamper-lock/${encodeURIComponent(String(complaintId))}`,
    { method: "POST", token }
  );
}

/* -------------------------------------------------------------------------- */
/* Case schedules (identity scoped to the signed-in PoliceOfficer)            */
/* -------------------------------------------------------------------------- */

export function fetchSchedules(token: string, signal?: AbortSignal): Promise<CaseSchedule[]> {
  return apiRequest<CaseSchedule[]>("/api/CaseSchedule", { token, signal });
}

export function createSchedule(payload: CreateSchedulePayload, token: string): Promise<string> {
  return apiRequest<string>("/api/CaseSchedule", {
    method: "POST",
    token,
    body: payload,
    responseType: "text",
  });
}

export function completeSchedule(scheduleId: number, token: string): Promise<string> {
  return apiRequest<string>(
    `/api/CaseSchedule/${encodeURIComponent(String(scheduleId))}/complete`,
    { method: "PUT", token, responseType: "text" }
  );
}

export function completeCaseSchedules(firId: number, token: string): Promise<string> {
  return apiRequest<string>(
    `/api/CaseSchedule/case/${encodeURIComponent(String(firId))}/complete`,
    { method: "PUT", token, responseType: "text" }
  );
}

/* -------------------------------------------------------------------------- */
/* Reminders (identity scoped to the signed-in PoliceOfficer)                 */
/* -------------------------------------------------------------------------- */

export function fetchReminders(token: string, signal?: AbortSignal): Promise<ReminderItem[]> {
  return apiRequest<ReminderItem[]>("/api/Reminder", { token, signal });
}

export function fetchActiveReminders(token: string, signal?: AbortSignal): Promise<ReminderItem[]> {
  return apiRequest<ReminderItem[]>("/api/Reminder/active", { token, signal });
}

export function createReminder(payload: CreateReminderPayload, token: string): Promise<string> {
  return apiRequest<string>("/api/Reminder", {
    method: "POST",
    token,
    body: payload,
    responseType: "text",
  });
}

export function completeReminder(reminderId: number, token: string): Promise<string> {
  return apiRequest<string>(
    `/api/Reminder/${encodeURIComponent(String(reminderId))}/complete`,
    { method: "PUT", token, responseType: "text" }
  );
}

/* -------------------------------------------------------------------------- */
/* Notifications (dbo.AppNotifications, scoped to the signed-in user)         */
/* -------------------------------------------------------------------------- */

export function fetchNotifications(token: string, signal?: AbortSignal): Promise<AppNotification[]> {
  return apiRequest<AppNotification[]>("/api/Notification", { token, signal });
}

export function fetchUnreadNotifications(
  token: string,
  signal?: AbortSignal
): Promise<AppNotification[]> {
  return apiRequest<AppNotification[]>("/api/Notification/unread", { token, signal });
}

export function markNotificationRead(notificationId: number, token: string): Promise<string> {
  return apiRequest<string>(
    `/api/Notification/${encodeURIComponent(String(notificationId))}/read`,
    { method: "PUT", token, responseType: "text" }
  );
}

export function deleteNotification(notificationId: number, token: string): Promise<string> {
  return apiRequest<string>(
    `/api/Notification/${encodeURIComponent(String(notificationId))}`,
    { method: "DELETE", token, responseType: "text" }
  );
}
