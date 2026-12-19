"use client";
/**
 * File: features/notifications/components/notification-list.tsx
 * Purpose: A person's last 50 notifications (Step 44), in the language of the app. Opening one marks it as read; only links inside our site.
 */
import { useRouter } from "next/navigation";
import { BellOff, CheckCheck } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import { useLocale, useT } from "@/i18n/provider";
import { formatDateTimeIn } from "@/lib/format";
import { useTimeZone } from "@/lib/time-zone";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { markRead } from "../actions";
import type { NotificationList as List, NotificationRow } from "../types";

export default function NotificationList({ list }: { list: List }) {
    const t = useT();
    const locale = useLocale();
    const tz = useTimeZone();
    const router = useRouter();
    const { pending, run } = useAction();
    if (list.rows.length === 0) return <EmptyState icon={BellOff} title={t("notify.none")} description={t("notify.noneText")} />;

    const open = (n: NotificationRow) => {
        const go = () => n.href?.startsWith("/") && !n.href.startsWith("//") && router.push(n.href);
        if (n.readAt) return go();
        run(() => markRead([n.id]), go);
    };
    return (
        <>
            {list.unread > 0 && (
                <button type="button" disabled={pending} onClick={() => run(() => markRead())} className="mb-3 inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg">
                    <CheckCheck className="size-4" /> {t("notify.readAll")}
                </button>
            )}
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card">
                {list.rows.map((n) => (
                    <li key={n.id}>
                        <button type="button" onClick={() => open(n)} className="flex w-full items-start gap-3 px-5 py-4 text-start hover:bg-bg">
                            <span className={cn("mt-2 size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-primary-600")} />
                            <span className="min-w-0">
                                <span dir={locale === "ar" && n.titleAr ? "rtl" : "auto"} className={cn("block text-ink", !n.readAt && "font-bold")}>{(locale === "ar" && n.titleAr) || n.title}</span>
                                <span dir={locale === "ar" && n.bodyAr ? "rtl" : "auto"} className="block text-small text-ink-2">{(locale === "ar" && n.bodyAr) || n.body}</span>
                                <span className="text-caption text-ink-3">{formatDateTimeIn(locale, n.createdAt, tz)}</span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </>
    );
}
