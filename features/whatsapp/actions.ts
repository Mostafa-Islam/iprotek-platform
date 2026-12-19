"use server";
/**
 * File: features/whatsapp/actions.ts
 * Purpose: Server Actions of the WhatsApp module (Step 44): reply as the office, mark as handled, and the dev page's "incoming" message.
 */
import { revalidatePath } from "next/cache";
import { apiSend, apiSendForm } from "@/lib/api";
import type { DevAnswer } from "./types";

export async function replyToContact(id: string, text: string) {
    const result = await apiSend("POST", `/whatsapp/contacts/${id}/reply`, { text });
    if (result.ok) revalidatePath("/whatsapp", "layout");
    return result;
}

export async function markHandled(id: string) {
    const result = await apiSend("POST", `/whatsapp/contacts/${id}/handled`);
    if (result.ok) revalidatePath("/whatsapp", "layout");
    return result;
}

// Development only (the API refuses it in production and without the demo provider)
export async function simulateIncoming(form: FormData) {
    const body = new FormData();
    for (const key of ["phone", "name", "text", "buttonId"]) {
        const value = form.get(key);
        if (typeof value === "string" && value) body.append(key, value);
    }
    const photo = form.get("photo");
    if (photo instanceof File && photo.size > 0) body.append("photo", photo, photo.name);
    return apiSendForm<DevAnswer>("/whatsapp/dev/incoming", body);
}
