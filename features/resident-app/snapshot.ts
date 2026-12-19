/**
 * File: features/resident-app/snapshot.ts
 * Purpose: The offline copy of the resident app in the browser (Step 44, client only): ONE small JSON (home, requests, bookings, card) in
 *          Cache Storage, keyed by the user. public/offline.html shows it without a connection.
 *          - saveSnapshot(user) first removes every copy of ANOTHER user, then stores the new one
 *          - clearSnapshots() on logout, on the login page and when an office user opens the portal
 *          Never in it: documents, chats, messages, phone numbers, amounts.
 */
const CACHE = "iprotek-snapshot";
const PREFIX = "/__snapshot/";

const supported = () => typeof window !== "undefined" && "caches" in window;

export async function saveSnapshot(userId: string): Promise<void> {
    if (!supported()) return;
    const cache = await caches.open(CACHE);
    const mine = `${PREFIX}${userId}`;
    // Somebody else's copy goes first, also when the new one can't be read
    for (const request of await cache.keys()) if (new URL(request.url).pathname !== mine) await cache.delete(request);
    const res = await fetch("/api/app/snapshot", { cache: "no-store" }).catch(() => null);
    if (!res?.ok || res.redirected) return;
    const body = await res.text();
    // The answer says whose it is: a login that changed in between never ends up under the wrong key
    if ((JSON.parse(body) as { userId?: string }).userId !== userId) return;
    await cache.put(mine, new Response(body, { headers: { "content-type": "application/json" } }));
}

export async function clearSnapshots(): Promise<void> {
    if (supported()) await caches.delete(CACHE);
}
