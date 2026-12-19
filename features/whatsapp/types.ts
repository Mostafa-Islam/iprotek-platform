/**
 * File: features/whatsapp/types.ts
 * Purpose: ⚠ Shapes of the WhatsApp API (Step 44): the inbox, one conversation, the message log, the dev page.
 */
export type MessageStatus = "RECEIVED" | "PROCESSED" | "QUEUED" | "SENT" | "DELIVERED" | "READ" | "FAILED";
export type ReplyButton = { id: string; title: string };

export type Contact = {
    id: string;
    phone: string;
    name: string | null; // null = unknown number
    profileName: string | null;
    kind: "resident" | "staff" | "unknown";
    residentId: string | null;
    place: string | null;
    needsReply: boolean;
    lastInboundAt: string | null;
    canReplyUntil: string | null; // WhatsApp's 24-hour window; null = closed
    updatedAt: string;
};
export type ContactRow = Contact & { lastRequest: { workRequestId: string; workRequestCode: string } | null };

export type WaMessage = { id: string; direction: "IN" | "OUT"; kind: string; body: string; status: MessageStatus; error: string | null; workRequestId: string | null; workRequestCode: string | null; sentByName: string | null; createdAt: string; hasPhoto: boolean; buttons: ReplyButton[] };
export type ConversationDetail = Contact & { messages: WaMessage[] };
export type LogRow = { id: string; contactId: string; name: string; direction: "IN" | "OUT"; kind: string; status: MessageStatus; error: string | null; attempts: number; workRequestId: string | null; workRequestCode: string | null; sentByName: string | null; createdAt: string };

export type DevAnswer = { contactId: string; messages: { id: string; direction: "IN" | "OUT"; kind: string; body: string; status: MessageStatus; workRequestCode: string | null; buttons: ReplyButton[] }[] };
