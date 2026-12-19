"use client";
/**
 * File: features/privileges/components/my-classes.tsx
 * Purpose: Classes for a resident (Step 44): my places first, then the coming dates grouped by day; book a seat, join the waitlist, give up
 *          my place. The API decides everything again under a lock and its message is shown.
 */
import { useState } from "react";
import { CalendarDays, Clock, Loader2, MapPin } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import EmptyState from "@/components/ui/empty-state";
import { pick } from "@/i18n";
import { useLocale, useT } from "@/i18n/provider";
import { formatDateIn, formatMoney, formatTime } from "@/lib/format";
import { useTimeZone } from "@/lib/time-zone";
import { useAction } from "@/lib/use-action";
import { bookClass, leaveClass } from "../actions";
import { KIND_ICON } from "../tones";
import type { MySession } from "../types";

export default function MyClasses({ sessions }: { sessions: MySession[] }) {
    const t = useT();
    const locale = useLocale();
    const tz = useTimeZone();
    const [busy, setBusy] = useState<string | null>(null);
    const [leaving, setLeaving] = useState<MySession | null>(null);
    const { pending, error, setError, run } = useAction();

    if (sessions.length === 0) return <EmptyState icon={CalendarDays} title={t("classes.none")} description={t("classes.noneText")} />;

    const card = (s: MySession) => {
        const Icon = KIND_ICON[s.kind];
        return (
            <li key={s.sessionId} className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-card">
                <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-control bg-primary-50 text-primary-600">
                        <Icon className="size-5" />
                    </span>
                    <div className="min-w-0">
                        <p className="font-semibold text-ink">{pick(locale, s.title, s.titleAr)}</p>
                        <p className="text-caption text-ink-3">{[t(`classes.kind.${s.kind}`), s.instructor && t("classes.with", { name: s.instructor })].filter(Boolean).join(" · ")}</p>
                    </div>
                </div>
                <div className="space-y-1 text-small text-ink-2">
                    <p className="flex items-center gap-2">
                        <Clock className="size-4 text-ink-3" /> {formatDateIn(locale, s.startsAt, tz)} · <span dir="ltr">{formatTime(s.startsAt, tz)}–{formatTime(s.endsAt, tz)}</span>
                    </p>
                    <p className="flex items-center gap-2">
                        <MapPin className="size-4 text-ink-3" /> {s.placeText}
                    </p>
                </div>
                {s.description && <p dir="auto" className="text-small whitespace-pre-line text-ink-3">{s.description}</p>}
                <div className="flex flex-wrap gap-2">
                    <Badge tone={s.price === null ? "success" : "primary"}>{s.price === null ? t("common.free") : formatMoney(s.price)}</Badge>
                    {s.mine ? <Badge tone={s.mine.status === "BOOKED" ? "success" : "warning"}>{s.mine.status === "BOOKED" ? t("classes.booked") : t("classes.waiting", { n: s.mine.position ?? 1 })}</Badge> : <Badge>{s.seatsLeft > 0 ? t("classes.seatsLeft", { n: s.seatsLeft }) : t("classes.full", { n: s.waiting })}</Badge>}
                    {!s.allowed && <Badge tone="warning">{t("classes.onlyFor", { tiers: s.tierNames.join(", ") })}</Badge>}
                    {s.cutoffHours > 0 && <Badge>{t("classes.cutoff", { hours: s.cutoffHours })}</Badge>}
                </div>
                {s.canBook && (
                    <button
                        type="button"
                        disabled={pending}
                        onClick={() => {
                            setBusy(s.sessionId);
                            run(() => bookClass(s.sessionId));
                        }}
                        className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                    >
                        {pending && busy === s.sessionId && <Loader2 className="size-4 animate-spin" />}
                        {s.seatsLeft > 0 ? t("classes.book") : t("classes.join")}
                    </button>
                )}
                {s.canLeave && (
                    <button type="button" onClick={() => (setError(null), setLeaving(s))} className="mt-auto h-11 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        {t("classes.leave")}
                    </button>
                )}
                {error && busy === s.sessionId && !leaving && (
                    <p role="alert" className="text-small text-danger">
                        {error}
                    </p>
                )}
            </li>
        );
    };
    const mine = sessions.filter((s) => s.mine);
    const others = sessions.filter((s) => !s.mine);
    const section = (title: string, list: MySession[]) =>
        list.length > 0 && (
            <section className="space-y-3">
                <h2 className="text-h3 font-semibold text-ink">{title}</h2>
                <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map(card)}</ul>
            </section>
        );

    return (
        <div className="space-y-8">
            {section(t("classes.mine"), mine)}
            {section(t("classes.coming"), others)}
            <ConfirmDialog open={!!leaving} title={t("classes.leaveTitle")} message={t("classes.leaveText")} confirmLabel={t("classes.leave")} pending={pending} error={error} onClose={() => setLeaving(null)} onConfirm={() => leaving?.mine && run(() => leaveClass(leaving.mine!.bookingId), () => setLeaving(null))} />
        </div>
    );
}
