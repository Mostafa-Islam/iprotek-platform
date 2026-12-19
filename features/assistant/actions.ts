"use server";
/**
 * File: features/assistant/actions.ts
 * Purpose: Server Actions of the Assistant module (Step 44): confirm / decline a prepared action, talk to the office, the knowledge base.
 *          Sending a message goes through app/api/assistant/messages (the answer is streamed; a Server Action can't stream).
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiGet, apiSend, apiSendForm } from "@/lib/api";
import type { Conversation } from "./types";

// ---------- Residents ----------

export async function readConversation(id: string): Promise<Conversation | undefined> {
    return apiGet<Conversation>(`/my-assistant/conversations/${encodeURIComponent(id)}`);
}

export async function confirmAction(conversationId: string, actionId: string) {
    const result = await apiSend<{ code: string; text: string }>("POST", `/my-assistant/conversations/${conversationId}/actions/${actionId}/confirm`);
    if (result.ok) for (const p of ["/work-requests", "/my-bookings", "/my-services", "/dashboard"]) revalidatePath(p, "layout");
    return result;
}

export async function declineAction(conversationId: string, actionId: string) {
    return apiSend("POST", `/my-assistant/conversations/${conversationId}/actions/${actionId}/decline`);
}

export async function askOffice(conversationId: string | null, text: string) {
    return apiSend<{ conversationId: string; code: string; text: string }>("POST", conversationId ? `/my-assistant/conversations/${conversationId}/office` : "/my-assistant/office", { text });
}

// ---------- Knowledge base ----------

async function changed<T>(result: ApiResult<T>): Promise<ApiResult<T>> {
    if (result.ok) revalidatePath("/assistant", "layout");
    return result;
}

export async function saveFaq(id: string | undefined, body: { question: string; answer: string; status: "ACTIVE" | "INACTIVE" }) {
    return changed(id ? await apiSend<unknown>("PATCH", `/assistant/knowledge/faq/${id}`, body) : await apiSend<unknown>("POST", "/assistant/knowledge/faq", body));
}

export async function uploadKnowledge(form: FormData) {
    const file = form.get("file");
    const body = new FormData();
    if (file instanceof File && file.size > 0) body.append("file", file, file.name);
    body.append("title", String(form.get("title") ?? ""));
    return changed(await apiSendForm<{ pieces: number }>("/assistant/knowledge/files", body, "The file is too large — at most 10 MB"));
}

export async function saveFileDetails(id: string, body: { title: string; status: "ACTIVE" | "INACTIVE" }) {
    return changed(await apiSend("PATCH", `/assistant/knowledge/files/${id}`, body));
}

export async function deleteKnowledge(id: string) {
    return changed(await apiSend("DELETE", `/assistant/knowledge/${id}`));
}
