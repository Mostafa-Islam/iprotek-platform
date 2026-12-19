/**
 * File: features/email-log/types.ts
 * Purpose: Types, labels and badge colours of the emails the platform sends (core, Step 41). Client-safe. Modules use
 *          EMAIL_STATUS_* for their own emails (owner reports, rent notices).
 *          ⚠ EMAIL_TYPE_LABEL is a copy of the API's src/email/email-types.ts — change both.
 */
import type { BadgeTone } from "@/components/ui/badge";

export type EmailStatus = "QUEUED" | "SENT" | "FAILED" | "CANCELLED";

export const EMAIL_STATUS_LABEL: Record<EmailStatus, string> = { QUEUED: "Waiting", SENT: "Sent", FAILED: "Failed", CANCELLED: "Cancelled" };
export const EMAIL_STATUS_TONE: Record<EmailStatus, BadgeTone> = { QUEUED: "primary", SENT: "success", FAILED: "danger", CANCELLED: "neutral" };
export const EMAIL_STATUS_OPTIONS = (Object.keys(EMAIL_STATUS_LABEL) as EmailStatus[]).map((value) => ({ value, label: EMAIL_STATUS_LABEL[value] }));

const EMAIL_TYPE_LABEL: Record<string, string> = { test: "Test email", "owner-report": "Monthly owner report", "rent-notice": "Overdue rent notice", newsletter: "Newsletter / memo", "event-cancelled": "Event cancelled", "low-rating": "Low rating alert", "inspection-form": "Signed move-in / move-out form", notification: "Notification" };
export const emailTypeLabel = (type: string) => EMAIL_TYPE_LABEL[type] ?? type;
export const EMAIL_TYPE_OPTIONS = Object.entries(EMAIL_TYPE_LABEL).map(([value, label]) => ({ value, label }));

// One row of the log (the API never sends the body or the attachments)
export type EmailRow = {
    id: string;
    type: string;
    to: string;
    subject: string;
    status: EmailStatus;
    attempts: number;
    nextAttemptAt: string | null; // FAILED: when it is tried again; null = given up
    lastError: string | null; // CANCELLED: why it wasn't needed
    sentAt: string | null;
    resendOfId: string | null;
    createdByName: string;
    createdAt: string;
    canResend: boolean;
};

export type EmailPage = { rows: EmailRow[]; total: number; page: number; pageSize: number };

// Filters (URL search params of /settings/email-log; dates YYYY-MM-DD in the company time zone)
export type EmailFilters = { status?: string; type?: string; from?: string; to?: string; q?: string; page?: string };
