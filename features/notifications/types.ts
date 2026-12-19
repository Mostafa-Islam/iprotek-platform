/**
 * File: features/notifications/types.ts
 * Purpose: ⚠ Shapes of the notifications API (Step 44, core). NOTIFICATION_TYPES = the types a resident can choose (copy of the API's
 *          src/notifications/notification-types.ts; their names are in i18n/).
 */
export const NOTIFICATION_TYPES = ["request-status", "booking-decision", "service-status", "class-seat", "announcement", "event-reminder", "event-cancelled", "rent-overdue", "office-reply"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type NotificationRow = { id: string; type: string; title: string; body: string; titleAr: string | null; bodyAr: string | null; href: string | null; readAt: string | null; createdAt: string };
export type NotificationList = { rows: NotificationRow[]; unread: number };

export type TypeChoice = { type: NotificationType; push: boolean; whatsapp: boolean; email: boolean; canWhatsapp: boolean; canEmail: boolean };
export type NotificationSettings = { types: TypeChoice[]; devices: { id: string; device: string | null; createdAt: string }[]; pushKey: string | null; locale: "en" | "ar" | null };
