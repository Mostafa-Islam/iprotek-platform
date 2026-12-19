"use server";
/**
 * File: features/notifications/actions.ts
 * Purpose: Server Actions for a person's own notifications (Step 44, core): mark as read, choices, app language, push devices.
 */
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { API_URL, apiSend, forwardedFor } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";
import type { TypeChoice } from "./types";

export async function markRead(ids?: string[]) {
    const result = await apiSend("POST", "/notifications/read", ids ? { ids } : {});
    if (result.ok) revalidatePath("/", "layout"); // the bell is in the layout
    return result;
}

export async function saveChoices(types: TypeChoice[]) {
    const result = await apiSend("PUT", "/notifications/settings", { types: types.map(({ type, push, whatsapp, email }) => ({ type, push, whatsapp, email })) });
    if (result.ok) revalidatePath("/notification-settings");
    return result;
}

export async function saveLocale(locale: "en" | "ar") {
    const result = await apiSend("PUT", "/notifications/locale", { locale });
    if (result.ok) revalidatePath("/", "layout");
    return result;
}

type BrowserSubscription = { endpoint: string; keys: { p256dh: string; auth: string } };

// The API names the device from the browser's user agent → sent along (apiSend doesn't)
export async function subscribePush(subscription: BrowserSubscription) {
    const userAgent = (await headers()).get("user-agent") ?? "";
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    const res = await fetch(`${API_URL}/notifications/push`, { method: "POST", headers: { "content-type": "application/json", "user-agent": userAgent, ...(token ? { authorization: `Bearer ${token}` } : {}), ...(await forwardedFor()) }, body: JSON.stringify(subscription) });
    if (!res.ok) {
        const message = (await res.json().catch(() => null))?.message;
        return { ok: false as const, error: Array.isArray(message) ? message.join(" • ") : (message ?? "Please try again") };
    }
    revalidatePath("/notification-settings");
    return { ok: true as const, data: null };
}

export async function unsubscribePush(by: { endpoint: string } | { id: string }) {
    const result = await apiSend("POST", "/notifications/push/remove", by);
    if (result.ok) revalidatePath("/notification-settings");
    return result;
}
