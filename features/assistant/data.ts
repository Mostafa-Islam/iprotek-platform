/**
 * File: features/assistant/data.ts
 * Purpose: Reads the Assistant module from the API (Step 44). Opening a transcript writes an audit row (the API does it).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import type { ReportResult } from "@/features/reports/types";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { ChatState, Conversation, KnowledgeEntry, Transcript, TranscriptRow } from "./types";

export const getChatState = async (): Promise<ChatState> => (await apiGet<ChatState>("/my-assistant")) ?? { resident: false, enabled: false, canAskOffice: false, conversations: [] };
export const getConversation = (id: string) => apiGet<Conversation>(`/my-assistant/conversations/${encodeURIComponent(id)}`);

export const getKnowledge = async () => (await apiGet<KnowledgeEntry[]>("/assistant/knowledge")) ?? [];
export const getAssistantUsage = (from: string, to: string) => apiGet<ReportResult>(`/assistant/usage${apiQuery({ from, to })}`);
export const getTranscripts = async () => (await apiGet<TranscriptRow[]>("/assistant/transcripts")) ?? [];
export const getTranscript = (id: string) => apiGet<Transcript>(`/assistant/transcripts/${encodeURIComponent(id)}`);
