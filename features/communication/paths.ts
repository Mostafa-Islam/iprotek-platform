/**
 * File: features/communication/paths.ts
 * Purpose: URLs of the module's files and pages (client-safe, Step 42). The files go through Next routes (lib/file-proxy.ts); the API
 *          checks every open: the office by its scope, residents by the audience.
 */

// ---------- Office ----------
export const announcementImageUrl = (id: string) => `/api/files/announcements/${id}`;
export const eventImageUrl = (id: string) => `/api/files/events/${id}`;
export const newsletterFileUrl = (id: string, fileId: string) => `/api/files/newsletters/${id}/${fileId}`;
export const attendeesExportUrl = (id: string) => `/api/events/${id}/attendees`;

// ---------- Residents ----------
export const COMMUNITY_LOGO_URL = "/api/files/my-community/logo";
export const myImageUrl = (kind: "announcements" | "events", id: string) => `/api/files/my-community/images/${kind}/${id}`;
export const myMessageFileUrl = (id: string, fileId: string) => `/api/files/my-community/messages/${id}/${fileId}`;
