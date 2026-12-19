/**
 * File: features/notifications/push-browser.ts
 * Purpose: Web push in the browser (Step 44, client only): what this browser can do, asking for the permission, the subscription.
 */
export type PushSupport = "ready" | "install-first" | "none";

// iPhone and iPad: push exists only inside the installed app
export function pushSupport(): PushSupport {
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return apple && !installed ? "install-first" : "ready";
    return apple && !installed ? "install-first" : "none";
}

export async function currentSubscription(): Promise<PushSubscription | null> {
    const registration = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    return (await registration?.pushManager?.getSubscription()) ?? null;
}

// The server's public key (base64url) as bytes
function keyBytes(key: string): Uint8Array<ArrayBuffer> {
    const base64 = key.replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
}

type Result = { ok: true; subscription: { endpoint: string; keys: { p256dh: string; auth: string } } } | { ok: false; reason: "denied" | "failed" };

// Must be called from a click: browsers only then show the question
export async function subscribeBrowser(publicKey: string): Promise<Result> {
    if ((await Notification.requestPermission()) !== "granted") return { ok: false, reason: "denied" };
    try {
        const registration = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
        const old = await registration.pushManager.getSubscription();
        const subscription = old ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
        const json = subscription.toJSON();
        if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) return { ok: false, reason: "failed" };
        return { ok: true, subscription: { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } } };
    } catch {
        return { ok: false, reason: "failed" };
    }
}
