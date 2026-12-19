/**
 * File: public/sw.js
 * Purpose: Service worker of the resident app (Step 44), written by hand:
 *          - keeps ONE page: /offline.html. A page that can't be loaded (no connection) shows it instead; it draws the small offline copy
 *            (features/resident-app/snapshot.ts). No other page, answer or file is ever cached here → nobody's data stays behind
 *          - push: shows the message; a tap opens the page inside the app (only addresses of this site)
 *          ⚠ Raise VERSION when offline.html changes.
 */
const VERSION = "iprotek-app-1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches
            .open(VERSION)
            .then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" })))
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((names) => Promise.all(names.filter((n) => n.startsWith("iprotek-app-") && n !== VERSION).map((n) => caches.delete(n))))
            .then(() => self.clients.claim()),
    );
});

// Only opening a page; everything else goes to the network untouched
self.addEventListener("fetch", (event) => {
    if (event.request.mode !== "navigate") return;
    event.respondWith(fetch(event.request).catch(async () => (await caches.match(OFFLINE)) ?? Response.error()));
});

self.addEventListener("push", (event) => {
    let message = {};
    try {
        message = event.data?.json() ?? {};
    } catch {
        // not ours
    }
    if (!message.title) return;
    event.waitUntil(self.registration.showNotification(message.title, { body: message.body, tag: message.tag, icon: "/images/app-192.png", dir: "auto", data: { href: message.href } }));
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const url = new URL(event.notification.data?.href || "/notifications", self.location.origin);
    const target = url.origin === self.location.origin ? url.href : `${self.location.origin}/notifications`;
    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (windows) => {
            const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
            if (!open) return self.clients.openWindow(target);
            await open.focus();
            return open.navigate(target).catch(() => self.clients.openWindow(target));
        }),
    );
});
