"use client";
/**
 * File: features/resident-app/components/app-effects.tsx
 * Purpose: Things of the resident app that draw nothing or little (Step 44): the service worker, the offline copy (every 10 minutes while the
 *          app is open), the page's language and direction, the "you are offline" bar, the install question; and ForgetSnapshot for the
 *          login page and the office portal.
 */
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { Share, Smartphone, WifiOff, X } from "lucide-react";
import { dirOf, type Locale } from "@/i18n";
import { useT } from "@/i18n/provider";
import { clearSnapshots, saveSnapshot } from "../snapshot";

const EVERY_MS = 10 * 60_000;

export function AppEffects({ userId, locale }: { userId: string; locale: Locale }) {
    useEffect(() => {
        if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
        const save = () => void saveSnapshot(userId).catch(() => undefined);
        save();
        const timer = setInterval(save, EVERY_MS);
        return () => clearInterval(timer);
    }, [userId]);

    // Dialogs and the browser itself read it from <html>
    useLayoutEffect(() => {
        const html = document.documentElement;
        html.lang = locale;
        html.dir = dirOf(locale);
        return () => {
            html.lang = "en";
            html.dir = "ltr";
        };
    }, [locale]);
    return null;
}

// The login page and the office portal: nothing of a resident stays on this device
export function ForgetSnapshot() {
    useEffect(() => void clearSnapshots().catch(() => undefined), []);
    return null;
}

const watchOnline = (tell: () => void) => {
    window.addEventListener("online", tell);
    window.addEventListener("offline", tell);
    return () => {
        window.removeEventListener("online", tell);
        window.removeEventListener("offline", tell);
    };
};

export function OfflineBar() {
    const t = useT();
    const online = useSyncExternalStore(watchOnline, () => navigator.onLine, () => true);
    if (online) return null;
    return (
        <p role="status" className="flex items-center justify-center gap-2 bg-warning-soft px-4 py-2 text-small font-medium text-warning-ink">
            <WifiOff className="size-4" /> {t("app.offline")}
        </p>
    );
}

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
const DISMISSED = "iprotek-install-dismissed";
const isInstalled = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

// "Add to home screen": the browser's own question on Android / desktop, the steps on iPhone. Closed once = not shown again
export function InstallPrompt() {
    const t = useT();
    const [event, setEvent] = useState<InstallEvent | null>(null);
    const [closed, setClosed] = useState(false);
    const apple = useSyncExternalStore(() => () => undefined, () => isApple() && !isInstalled() && !localStorage.getItem(DISMISSED), () => false);

    useEffect(() => {
        // Keep the event only when our own card will show it. Closed once → leave it alone, so the browser's own "Install app" stays
        // available (calling preventDefault() always hid it for good, Step 45)
        const keep = (e: Event) => {
            if (localStorage.getItem(DISMISSED)) return;
            e.preventDefault();
            setEvent(e as InstallEvent);
        };
        window.addEventListener("beforeinstallprompt", keep);
        return () => window.removeEventListener("beforeinstallprompt", keep);
    }, []);

    if (closed || (!event && !apple)) return null;
    const close = () => {
        localStorage.setItem(DISMISSED, "1");
        setClosed(true);
    };
    // The browser may refuse to show its question; either way this event can't be used a second time
    const install = async (e: InstallEvent) => {
        await e.prompt().catch(() => undefined);
        setEvent(null);
    };
    return (
        <div className="mb-4 flex items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-card">
            <Smartphone className="size-6 shrink-0 text-primary-600" />
            <p className="flex-1 text-small text-ink-2">
                {event ? t("app.install") : t("app.installApple")} {!event && <Share className="inline size-4" aria-hidden />}
            </p>
            {event && (
                <button type="button" onClick={() => void install(event)} className="h-10 rounded-control bg-primary-600 px-4 text-small font-medium text-white">
                    {t("app.installButton")}
                </button>
            )}
            <button type="button" onClick={close} aria-label={t("common.close")} className="grid size-9 place-items-center rounded-control text-ink-3 hover:bg-bg">
                <X className="size-4" />
            </button>
        </div>
    );
}
