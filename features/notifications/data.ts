/**
 * File: features/notifications/data.ts
 * Purpose: Reads the logged-in person's own notifications (Step 44, core). cache() = one call per page, shared by the bell and the page.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { cache } from "react";
import { apiGet } from "@/lib/api";
import type { NotificationList, NotificationSettings } from "./types";

export const getNotifications = cache(async (): Promise<NotificationList> => (await apiGet<NotificationList>("/notifications")) ?? { rows: [], unread: 0 });
export const getNotificationSettings = () => apiGet<NotificationSettings>("/notifications/settings");
