/**
 * File: features/communication/payload.ts
 * Purpose: Form values ⇄ API bodies of the Communication module (Step 42): "" → null, stored times → datetime-local text in the
 *          company time zone, a record → the default values of its Edit form.
 */
import { formatTime, todayKey } from "@/lib/format";
import type { AnnouncementFormValues, EventFormValues, NewsletterFormValues } from "./schema";
import type { Announcement, Audience, AudienceValue, CommunityEvent, Newsletter } from "./types";

const EMPTY_AUDIENCE: AudienceValue = { wholeCompany: false, groups: [], targets: [] };

// The stored audience without its labels
const toAudienceValue = (a: Audience): AudienceValue => ({
    wholeCompany: a.wholeCompany,
    groups: a.groups,
    targets: a.targets.map(({ buildingId, levelId, unitId }) => ({ buildingId, levelId, unitId })),
});

// "2026-12-20T15:00:00Z" → "2026-12-20T18:00" (company time zone), the value of a datetime-local field
export const toLocalInput = (iso: string, tz: string) => `${todayKey(tz, new Date(iso))}T${formatTime(iso, tz)}`;

// ---------- Announcement ----------
export const toAnnouncementForm = (a: Announcement | undefined, tz: string): AnnouncementFormValues =>
    a
        ? { title: a.title, body: a.body, priority: a.priority, pinned: a.pinned, startsOn: a.startsOn, endsOn: a.endsOn ?? "", audience: toAudienceValue(a.audience) }
        : { title: "", body: "", priority: "NORMAL", pinned: false, startsOn: todayKey(tz), endsOn: "", audience: EMPTY_AUDIENCE };
export const toAnnouncementPayload = (v: AnnouncementFormValues) => ({ ...v, endsOn: v.endsOn || null });
export type AnnouncementPayload = ReturnType<typeof toAnnouncementPayload>;

// ---------- Newsletter ----------
export const toNewsletterForm = (n?: Newsletter): NewsletterFormValues =>
    n ? { kind: n.kind, title: n.title, body: n.body, audience: toAudienceValue(n.audience) } : { kind: "NEWSLETTER", title: "", body: "", audience: EMPTY_AUDIENCE };

// ---------- Event ----------
export const toEventForm = (e: CommunityEvent | undefined, tz: string): EventFormValues =>
    e
        ? {
              title: e.title,
              description: e.description,
              placeUnitId: e.placeUnitId ?? "",
              placeText: e.placeUnitId ? "" : e.placeText,
              startsAt: toLocalInput(e.startsAt, tz),
              endsAt: toLocalInput(e.endsAt, tz),
              rsvpEnabled: e.rsvpEnabled,
              rsvpDeadline: e.rsvpDeadline ? toLocalInput(e.rsvpDeadline, tz) : "",
              capacity: e.capacity === null ? "" : String(e.capacity),
              audience: toAudienceValue(e.audience),
          }
        : { title: "", description: "", placeUnitId: "", placeText: "", startsAt: "", endsAt: "", rsvpEnabled: true, rsvpDeadline: "", capacity: "", audience: EMPTY_AUDIENCE };
export const toEventPayload = (v: EventFormValues) => ({
    ...v,
    placeUnitId: v.placeUnitId || null,
    placeText: v.placeUnitId ? "" : v.placeText,
    rsvpDeadline: v.rsvpEnabled && v.rsvpDeadline ? v.rsvpDeadline : null,
    capacity: v.rsvpEnabled && v.capacity ? Number(v.capacity) : null,
});
export type EventPayload = ReturnType<typeof toEventPayload>;
