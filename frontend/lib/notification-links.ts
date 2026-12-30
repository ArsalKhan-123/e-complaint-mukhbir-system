import type { AppNotification } from "@/types/operations";

export interface NotificationTarget {
  href: string;
  label: string;
}

/**
 * Resolves where a notification should take the user based on the message
 * written by the backend and its optional reminder link.
 */
export function getNotificationTarget(
  notification: Pick<AppNotification, "reminderId" | "message">
): NotificationTarget {
  const complaintMatch = notification.message.match(/complaint\s*#(\d+)/i);
  if (complaintMatch) {
    const complaintId = Number(complaintMatch[1]);
    if (Number.isInteger(complaintId) && complaintId > 0) {
      return { href: `/complaints/${complaintId}`, label: "Open complaint" };
    }
  }

  const firMatch = notification.message.match(/\bFIR-\d{4}-(\d+)\b/i);
  if (firMatch) {
    const complaintId = Number(firMatch[1]);
    if (Number.isInteger(complaintId) && complaintId > 0) {
      return { href: `/complaints/${complaintId}`, label: "Open case details" };
    }
  }

  if (notification.reminderId !== null || /\breminder\b/i.test(notification.message)) {
    return { href: "/reminders", label: "Open reminders" };
  }

  if (/\bFIR\b/i.test(notification.message)) {
    return { href: "/schedules", label: "Open schedules" };
  }

  return { href: "/notifications", label: "Open notifications" };
}
