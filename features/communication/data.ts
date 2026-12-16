/**
 * File: features/communication/data.ts
 * Purpose: Reads the Communication module from the NestJS API (Step 42): office — announcements, newsletters, events, the audience
 *          picker's places; residents — Welcome home, Messages, My events. The API applies the company, the module, the
 *          permissions, the data scope and the audience; its shapes are used as they are (types.ts).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { Announcement, CommunityEvent, CommunityEventDetail, FormOptions, MyCommunity, MyEvent, MyMessage, MyMessageDetail, Newsletter, NewsletterDetail, NewsletterPreview } from "./types";

// ---------- Office ----------

// Places I may address (needs a create / edit permission of the module)
export const getCommunicationOptions = async () => apiGet<FormOptions>("/communication/form-options");

export const getAnnouncements = async (): Promise<Announcement[]> => (await apiGet<Announcement[]>("/announcements")) ?? [];
export const getAnnouncement = async (id: string) => apiGet<Announcement>(`/announcements/${encodeURIComponent(id)}`);

export const getNewsletters = async (): Promise<Newsletter[]> => (await apiGet<Newsletter[]>("/newsletters")) ?? [];
export const getNewsletter = async (id: string) => apiGet<NewsletterDetail>(`/newsletters/${encodeURIComponent(id)}`);
// The email as it goes out + who it reaches now
export const getNewsletterPreview = async (id: string) => apiGet<NewsletterPreview>(`/newsletters/${encodeURIComponent(id)}/preview`);

export const getEvents = async (): Promise<CommunityEvent[]> => (await apiGet<CommunityEvent[]>("/events")) ?? [];
export const getEvent = async (id: string) => apiGet<CommunityEventDetail>(`/events/${encodeURIComponent(id)}`);

// ---------- Residents ----------

// resident null = this login isn't a resident who lives in a unit now
export const getMyCommunity = async () => apiGet<MyCommunity>("/my-community");
export const getMyMessages = async () => (await apiGet<{ resident: boolean; messages: MyMessage[] }>("/my-community/messages")) ?? { resident: false, messages: [] };
export const getMyMessage = async (id: string) => apiGet<MyMessageDetail>(`/my-community/messages/${encodeURIComponent(id)}`);
export const getMyEvents = async () => (await apiGet<{ resident: boolean; events: MyEvent[] }>("/my-community/events")) ?? { resident: false, events: [] };
