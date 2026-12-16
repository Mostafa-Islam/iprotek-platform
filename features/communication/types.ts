/**
 * File: features/communication/types.ts
 * Purpose: Types, labels, badge colours and limits of the Communication module (Step 42). Client-safe.
 *          ⚠ Shapes = the answers of the API (src/communication/…); RESIDENT_GROUP_OPTIONS = audience-rules.ts; the limits =
 *          rsvp-rules.ts, newsletter.schema.ts, communication-context.ts — change both.
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { ResidentType } from "@/features/users/types";

// ---------- Limits ----------
export const MAX_IMAGE_MB = 5;
export const MAX_NEWSLETTER_FILES = 3;
export const MAX_NEWSLETTER_FILE_MB = 5;
export const MAX_NEWSLETTER_TOTAL_MB = 10; // all files together
export const MAX_GUESTS = 10;

// ---------- Audience ----------
export type ResidentGroup = "OWNER" | "TENANT" | "FAMILY";
export const RESIDENT_GROUP_OPTIONS: { value: ResidentGroup; label: string }[] = [
    { value: "OWNER", label: "Owners" },
    { value: "TENANT", label: "Tenants" },
    { value: "FAMILY", label: "Family members" },
];
export type AudienceTarget = { buildingId: string; levelId: string | null; unitId: string | null };
export type AudienceValue = { wholeCompany: boolean; groups: ResidentGroup[]; targets: AudienceTarget[] };
export type Audience = { wholeCompany: boolean; groups: ResidentGroup[]; targets: (AudienceTarget & { label: string })[]; label: string };
export type AudienceCount = { residents: number; withoutEmail: number };

// Places this user may address (GET /communication/form-options)
export type FormOptions = {
    canWholeCompany: boolean;
    buildings: {
        id: string;
        code: string;
        name: string;
        levels: { id: string; name: string; units: { id: string; number: string }[] }[];
        areas: { id: string; number: string; type: string }[]; // common areas = places for events
    }[];
};

export type Can = { create: boolean; edit: boolean; delete: boolean; approve: boolean; export?: boolean };

// ---------- Announcements ----------
export type AnnouncementState = "DRAFT" | "SCHEDULED" | "PUBLISHED" | "EXPIRED" | "ARCHIVED";
export const ANNOUNCEMENT_STATE_LABEL: Record<AnnouncementState, string> = { DRAFT: "Draft", SCHEDULED: "Scheduled", PUBLISHED: "Published", EXPIRED: "Expired", ARCHIVED: "Archived" };
export const ANNOUNCEMENT_STATE_TONE: Record<AnnouncementState, BadgeTone> = { DRAFT: "neutral", SCHEDULED: "indigo", PUBLISHED: "success", EXPIRED: "warning", ARCHIVED: "neutral" };
export type Priority = "NORMAL" | "IMPORTANT";

export type Announcement = {
    id: string;
    title: string;
    body: string;
    priority: Priority;
    pinned: boolean;
    startsOn: string; // YYYY-MM-DD
    endsOn: string | null; // null = until it is archived
    state: AnnouncementState;
    hasImage: boolean;
    audience: Audience;
    reach: number; // residents in the audience now
    readCount: number;
    publishedAt: string | null;
    publishedByName: string | null;
    archivedAt: string | null;
    archivedByName: string | null;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
};

// ---------- Newsletters ----------
export type NewsletterKind = "NEWSLETTER" | "MEMO";
export const NEWSLETTER_KIND_LABEL: Record<NewsletterKind, string> = { NEWSLETTER: "Newsletter", MEMO: "Memo" };
export type NewsletterStatus = "DRAFT" | "SCHEDULED" | "SENT";
export const NEWSLETTER_STATUS_LABEL: Record<NewsletterStatus, string> = { DRAFT: "Draft", SCHEDULED: "Scheduled", SENT: "Sent" };
export const NEWSLETTER_STATUS_TONE: Record<NewsletterStatus, BadgeTone> = { DRAFT: "neutral", SCHEDULED: "indigo", SENT: "success" };

// Email numbers add up to the residents: sent + waiting + failed + noEmail + emailOff
export type DeliverySummary = { residents: number; read: number; sent: number; waiting: number; failed: number; noEmail: number; emailOff: number };
export type StoredFile = { id: string; fileName: string; mimeType: string; size: number };

export type Newsletter = {
    id: string;
    kind: NewsletterKind;
    title: string;
    body: string;
    status: NewsletterStatus;
    scheduledFor: string | null;
    scheduledByName: string | null;
    scheduleNote: string | null; // why a scheduled one went back to draft
    sentAt: string | null;
    sentByName: string | null;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
    audience: Audience;
    files: StoredFile[];
    delivery: DeliverySummary | null; // null until it is sent
};

export type RecipientEmail = "SENT" | "WAITING" | "FAILED" | "NO_EMAIL" | "EMAIL_OFF";
export const RECIPIENT_EMAIL_LABEL: Record<RecipientEmail, string> = { SENT: "Sent", WAITING: "Waiting", FAILED: "Failed", NO_EMAIL: "No email address", EMAIL_OFF: "Email was off" };
export const RECIPIENT_EMAIL_TONE: Record<RecipientEmail, BadgeTone> = { SENT: "success", WAITING: "primary", FAILED: "danger", NO_EMAIL: "warning", EMAIL_OFF: "neutral" };
export type Recipient = { id: string; residentName: string; residentType: ResidentType; buildingName: string; unitNumber: string; readAt: string | null; email: RecipientEmail };
export type NewsletterDetail = Newsletter & { emailsOn: boolean; recipients: Recipient[] };
export type NewsletterPreview = AudienceCount & { subject: string; html: string; emailsOn: boolean };

// ---------- Events ----------
export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";
export type RsvpAnswer = "GOING" | "NOT_GOING";
export type CommunityEvent = {
    id: string;
    title: string;
    description: string;
    placeUnitId: string | null;
    placeText: string;
    startsAt: string;
    endsAt: string;
    rsvpEnabled: boolean;
    rsvpDeadline: string | null;
    capacity: number | null;
    status: EventStatus;
    hasImage: boolean;
    audience: Audience;
    going: number; // residents
    notGoing: number;
    places: number; // residents + guests
    publishedAt: string | null;
    publishedByName: string | null;
    cancelledAt: string | null;
    cancelledByName: string | null;
    cancelReason: string | null;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
};
export type Attendee = { id: string; residentName: string; buildingName: string; unitNumber: string; answer: RsvpAnswer; guests: number; answeredAt: string };
export type CommunityEventDetail = CommunityEvent & { reach: number; emailsOn: boolean; attendees: Attendee[] };

// "Past" isn't stored: it comes from the end time
export type EventState = EventStatus | "PAST";
export const eventState = (e: { status: EventStatus; endsAt: string }, now: number): EventState => (e.status === "PUBLISHED" && new Date(e.endsAt).getTime() <= now ? "PAST" : e.status);
export const EVENT_STATE_LABEL: Record<EventState, string> = { DRAFT: "Draft", PUBLISHED: "Published", CANCELLED: "Cancelled", PAST: "Past" };
export const EVENT_STATE_TONE: Record<EventState, BadgeTone> = { DRAFT: "neutral", PUBLISHED: "success", CANCELLED: "danger", PAST: "neutral" };

// ---------- Residents (GET /my-community…) ----------
export type MyAnnouncement = { id: string; title: string; body: string; priority: Priority; pinned: boolean; startsOn: string; hasImage: boolean; read: boolean };
export type MyEvent = {
    id: string;
    title: string;
    description: string;
    placeText: string;
    startsAt: string;
    endsAt: string;
    rsvpEnabled: boolean;
    rsvpDeadline: string | null;
    status: "PUBLISHED" | "CANCELLED";
    cancelReason: string | null;
    hasImage: boolean;
    placesLeft: number | null; // for me and my guests; null = no limit
    closedReason: string | null; // null = I can answer
    myAnswer: { answer: RsvpAnswer; guests: number } | null;
};
export type MyCommunity = {
    companyName: string;
    hasLogo: boolean;
    resident: { name: string; unitNumber: string; buildingName: string } | null; // null = not a resident's login
    announcements: MyAnnouncement[];
    events: MyEvent[];
    unreadMessages: number;
};
export type MyMessage = { id: string; kind: NewsletterKind; title: string; sentAt: string; read: boolean; files: number };
export type MyMessageDetail = Omit<MyMessage, "files"> & { body: string; files: StoredFile[] };
