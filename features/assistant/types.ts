/**
 * File: features/assistant/types.ts
 * Purpose: ⚠ Shapes of the Assistant API (Step 44): the residents' chat, the knowledge base, transcripts.
 */
export type DetailLabel = "type" | "title" | "description" | "place" | "facility" | "service" | "date" | "time" | "guests" | "price" | "note" | "plate" | "parking";
export type ActionCard = { id: string; tool: string; details: { label: DetailLabel; value: string }[]; expiresAt: string };

export type ChatRole = "RESIDENT" | "ASSISTANT" | "SYSTEM";
export type ChatMessage = { id: string; role: ChatRole; text: string; createdAt: string };
export type ChatState = { resident: boolean; enabled: boolean; canAskOffice: boolean; conversations: { id: string; title: string; createdAt: string; lastMessageAt: string }[] };
export type Conversation = { id: string; messages: ChatMessage[]; action: ActionCard | null };
// The "done" event of a sent message
export type ChatAnswer = { conversationId: string; messageId: string; text: string; failed: boolean; action: ActionCard | null };

export type KnowledgeEntry = {
    id: string;
    kind: "FAQ" | "FILE";
    title: string;
    answer: string | null;
    preview: string | null;
    fileName: string | null;
    size: number | null;
    status: "ACTIVE" | "INACTIVE";
    pieces: number;
    createdByName: string;
    updatedAt: string;
};

export type TranscriptRow = { id: string; channel: "APP" | "WHATSAPP"; residentName: string; buildingName: string | null; messages: number; handedOffAt: string | null; workRequestId: string | null; workRequestCode: string | null; createdAt: string; lastMessageAt: string };
export type Transcript = { id: string; channel: "APP" | "WHATSAPP"; residentId: string | null; residentName: string; handedOffAt: string | null; workRequestId: string | null; workRequestCode: string | null; createdAt: string; messages: (ChatMessage & { toolsUsed: string[]; failed: boolean })[] };
