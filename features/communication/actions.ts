"use server";
/**
 * File: features/communication/actions.ts
 * Purpose: Server Actions of the Communication module (Step 42): announcements (draft, edit, image, publish, archive, delete), newsletters
 *          (draft, edit, files, test, send, schedule, delete), events (draft, edit, image, publish, cancel, delete), the audience
 *          count of the picker; residents — mark as read, answer an event. The API checks every rule and its message is shown.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend, apiSendForm } from "@/lib/api";
import type { AnnouncementPayload, EventPayload } from "./payload";
import type { NewsletterFormValues } from "./schema";
import type { AudienceCount, AudienceValue, RsvpAnswer } from "./types";

// Pages that show the module's records (office, residents, the Welcome home)
function refresh() {
    for (const path of ["/announcements", "/newsletters", "/events", "/messages"]) revalidatePath(path, "layout");
    revalidatePath("/my-events");
    revalidatePath("/dashboard");
}

// Run one API call, reload on success
async function send<T = unknown>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> {
    const result = await apiSend<T>(method, path, body);
    if (result.ok) refresh();
    return result;
}

// Files of a form field, sent on under the API's field name
async function sendFiles(path: string, form: FormData, field: "file" | "files"): Promise<ApiResult<unknown>> {
    const body = new FormData();
    for (const f of form.getAll(field)) if (f instanceof File && f.size > 0) body.append(field, f, f.name);
    const result = await apiSendForm(path, body, "A file is too large — at most 5 MB each");
    if (result.ok) refresh();
    return result;
}

// ---------- Audience picker ----------

// "N residents, M without email" (nothing is saved)
export async function countAudience(audience: AudienceValue): Promise<ApiResult<AudienceCount>> {
    return apiSend<AudienceCount>("POST", "/communication/audience-preview", audience);
}

// ---------- Announcements ----------

export async function createAnnouncement(payload: AnnouncementPayload) {
    return send<{ id: string }>("POST", "/announcements", payload);
}
export async function updateAnnouncement(id: string, payload: AnnouncementPayload) {
    return send("PATCH", `/announcements/${id}`, payload);
}
export async function publishAnnouncement(id: string) {
    return send("POST", `/announcements/${id}/publish`);
}
// Final: residents don't see it any more
export async function archiveAnnouncement(id: string) {
    return send("POST", `/announcements/${id}/archive`);
}
// Drafts only
export async function deleteAnnouncement(id: string) {
    return send("DELETE", `/announcements/${id}`);
}

// ---------- Cover image (announcements and events) ----------

export async function uploadCover(kind: "announcements" | "events", id: string, form: FormData) {
    return sendFiles(`/${kind}/${id}/image`, form, "file");
}
export async function removeCover(kind: "announcements" | "events", id: string) {
    return send("DELETE", `/${kind}/${id}/image`);
}

// ---------- Newsletters ----------

export async function createNewsletter(values: NewsletterFormValues) {
    return send<{ id: string }>("POST", "/newsletters", values);
}
export async function updateNewsletter(id: string, values: NewsletterFormValues) {
    return send("PATCH", `/newsletters/${id}`, values);
}
export async function uploadNewsletterFiles(id: string, form: FormData) {
    return sendFiles(`/newsletters/${id}/files`, form, "files");
}
export async function removeNewsletterFile(id: string, fileId: string) {
    return send("DELETE", `/newsletters/${id}/files/${fileId}`);
}
// One email to my own login address
export async function sendTestNewsletter(id: string) {
    return apiSend<{ to: string }>("POST", `/newsletters/${id}/test`);
}
export async function sendNewsletter(id: string) {
    return send<{ residents: number; emails: number }>("POST", `/newsletters/${id}/send`);
}
// at = "2026-12-20T18:00", company time zone
export async function scheduleNewsletter(id: string, at: string) {
    return send("POST", `/newsletters/${id}/schedule`, { at });
}
export async function unscheduleNewsletter(id: string) {
    return send("POST", `/newsletters/${id}/unschedule`);
}
export async function deleteNewsletter(id: string) {
    return send("DELETE", `/newsletters/${id}`);
}

// ---------- Events ----------

export async function createEvent(payload: EventPayload) {
    return send<{ id: string }>("POST", "/events", payload);
}
export async function updateEvent(id: string, payload: EventPayload) {
    return send("PATCH", `/events/${id}`, payload);
}
export async function publishEvent(id: string) {
    return send("POST", `/events/${id}/publish`);
}
export async function cancelEvent(id: string, reason: string) {
    return send<{ going: number; notified: number }>("POST", `/events/${id}/cancel`, { reason });
}
export async function deleteEvent(id: string) {
    return send("DELETE", `/events/${id}`);
}

// ---------- Residents ----------

export async function markAnnouncementRead(id: string) {
    return send("POST", `/my-community/announcements/${id}/read`);
}
export async function markMessageRead(id: string) {
    return send("POST", `/my-community/messages/${id}/read`);
}
// Full or closed → the API's 409 message
export async function answerEvent(id: string, answer: RsvpAnswer, guests: number) {
    return send("POST", `/my-community/events/${id}/answer`, { answer, guests });
}
