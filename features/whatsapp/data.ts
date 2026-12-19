/**
 * File: features/whatsapp/data.ts
 * Purpose: Reads the WhatsApp module from the API (Step 44). Opening a conversation writes an audit row (the API does it).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { ContactRow, ConversationDetail, LogRow } from "./types";

export const getContacts = async () => (await apiGet<ContactRow[]>("/whatsapp/contacts")) ?? [];
export const getConversation = (id: string) => apiGet<ConversationDetail>(`/whatsapp/contacts/${encodeURIComponent(id)}`);
export const getMessageLog = async () => (await apiGet<LogRow[]>("/whatsapp/log")) ?? [];
export const getWebhookPath = async () => (await apiGet<{ path: string }>("/whatsapp/webhook"))?.path ?? null;
