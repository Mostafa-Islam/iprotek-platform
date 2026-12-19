/**
 * File: features/dashboard/components/widget-card.tsx
 * Purpose: Shared parts of the dashboard widgets (core, server-safe — used by core and module widgets):
 *          - WidgetCard: white card (16px radius, lifts on hover, fades in) with an icon + title, header extras,
 *            an optional "View all" link and the content
 *          - WidgetEmpty: the plain "nothing here" line of a widget (optional icon, e.g. a check)
 *          - WidgetSkeleton: placeholder in the widget's final shape (KPI rows, chart, list, tiles) for <Suspense>
 *          - KpiTile: coloured icon badge, label, big number, caption; the whole tile is the link. "main" or "slim";
 *            "calm" = a good zero (e.g. nothing overdue) → success caption instead of the alarm colours
 *          - TopList: up to 5 rows with a coloured start accent (code + title, a line under it, badge / text on the end)
 */
import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import Badge from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { WidgetSize, WidgetSkeletonKind } from "../catalog";
import type { KpiTone, TopRow } from "../types";
import { Tx } from "@/i18n/tx";

// Grid width of each size (12 columns on large screens)
export const SIZE_CLASS: Record<WidgetSize, string> = {
    full: "lg:col-span-12",
    wide: "lg:col-span-8",
    half: "lg:col-span-6",
    third: "lg:col-span-4",
};

// Card look shared by widgets and KPI tiles: hover lift (motion-safe only) + fade-in when it streams in
export const CARD_CLASS =
    "rounded-card border border-border bg-surface shadow-card transition duration-200 hover:shadow-pop motion-safe:animate-fade-in motion-safe:hover:-translate-y-0.5";

type WidgetCardProps = {
    title: string;
    icon?: LucideIcon;
    iconTone?: KpiTone;
    viewAll?: { href: string; label?: string };
    extra?: React.ReactNode; // header extras (chips, toggles)
    children: React.ReactNode;
    className?: string;
};

export function WidgetCard({ title, icon: Icon, iconTone = "primary", viewAll, extra, children, className }: WidgetCardProps) {
    return (
        <section className={cn("flex h-full flex-col p-5", CARD_CLASS, className)}>
            {/* ---------- Header ---------- */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <h2 className="flex items-center gap-2 font-semibold text-ink">
                    {Icon && (
                        <span className={cn("grid size-7 place-items-center rounded-lg", BADGE[iconTone])}>
                            <Icon className="size-4" aria-hidden />
                        </span>
                    )}
                    <Tx>{title}</Tx>
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                    {extra}
                    {viewAll && (
                        <Link href={viewAll.href} className="inline-flex items-center gap-1 text-small font-medium text-primary-600 hover:underline">
                            <Tx>{viewAll.label ?? "View all"}</Tx>
                            <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden />
                        </Link>
                    )}
                </div>
            </div>
            <div className="flex-1">{children}</div>
        </section>
    );
}

export function WidgetEmpty({ children, icon: Icon, tone }: { children: React.ReactNode; icon?: LucideIcon; tone?: "success" }) {
    return (
        <div className={cn("flex flex-col items-center gap-2 py-6 text-center text-small", tone === "success" ? "text-success-ink" : "text-ink-3")}>
            {Icon && (
                <span className={cn("grid size-10 place-items-center rounded-full", tone === "success" ? "bg-success-soft text-success" : "bg-bg text-ink-3")}>
                    <Icon className="size-5" aria-hidden />
                </span>
            )}
            <p><Tx>{children}</Tx></p>
        </div>
    );
}

// ---------- Skeletons (same shape as the loaded widget → no jump) ----------

const Bar = ({ className }: { className: string }) => <div className={cn("rounded bg-bg", className)} />;

export function WidgetSkeleton({ size, kind = "list" }: { size: WidgetSize; kind?: WidgetSkeletonKind }) {
    if (kind === "kpis") {
        return (
            <div className={cn("col-span-12 animate-pulse space-y-3", SIZE_CLASS[size])} aria-hidden>
                <Bar className="h-4 w-48" />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="h-32 rounded-card border border-border bg-surface" />
                    ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="h-16 rounded-card border border-border bg-surface" />
                    ))}
                </div>
            </div>
        );
    }
    return (
        <div className={cn("col-span-12 animate-pulse rounded-card border border-border bg-surface p-5 shadow-card", SIZE_CLASS[size])} aria-hidden>
            <Bar className="mb-4 h-5 w-44" />
            {kind === "chart" && <Bar className="h-56 w-full" />}
            {kind === "tiles" && (
                <div className="grid grid-cols-2 gap-3">
                    {[0, 1, 2, 3].map((i) => (
                        <Bar key={i} className="h-16" />
                    ))}
                </div>
            )}
            {kind === "list" && (
                <div className="space-y-2">
                    {[0, 1, 2, 3, 4].map((i) => (
                        <Bar key={i} className="h-12 w-full" />
                    ))}
                </div>
            )}
        </div>
    );
}

// ---------- KPI tiles ----------

// Icon badge colours (design tokens)
const BADGE: Record<KpiTone, string> = {
    primary: "bg-primary-50 text-primary-600",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    purple: "bg-purple-soft text-purple",
    indigo: "bg-indigo-soft text-indigo",
    teal: "bg-teal-soft text-teal",
};

// Number colour: alarms keep their colour on the number too (red overdue, amber due today)
const NUMBER: Partial<Record<KpiTone, string>> = { danger: "text-danger", warning: "text-warning-ink" };

type KpiTileProps = {
    label: string;
    value: React.ReactNode;
    caption?: string;
    href?: string;
    tone?: KpiTone;
    icon?: LucideIcon;
    visual?: React.ReactNode; // instead of the icon badge (e.g. the PPM ring)
    size?: "main" | "slim";
    calm?: string; // set when the number is a good zero → this caption in green, no alarm colours
};

export function KpiTile({ label, value, caption, href, tone = "primary", icon: Icon, visual, size = "main", calm }: KpiTileProps) {
    const shownTone: KpiTone = calm ? "success" : tone;
    const badge =
        visual ??
        (Icon && (
            <span className={cn("grid shrink-0 place-items-center rounded-control", BADGE[shownTone], size === "main" ? "size-10" : "size-9")}>
                <Icon className={size === "main" ? "size-5" : "size-4"} aria-hidden />
            </span>
        ));
    const number = <p className={cn("font-bold tabular-nums", size === "main" ? "text-display" : "text-h2", calm ? "text-ink" : (NUMBER[tone] ?? "text-ink"))}>{value}</p>;
    const captionLine = (calm ?? caption) && <p className={cn("text-caption", calm ? "font-medium text-success-ink" : "text-ink-3")}><Tx>{calm ?? caption}</Tx></p>;

    const body =
        size === "main" ? (
            <>
                <div className="flex items-center justify-between gap-3">
                    <p className="text-small font-medium text-ink-2"><Tx>{label}</Tx></p>
                    {badge}
                </div>
                <div className="mt-2">{number}</div>
                {captionLine}
            </>
        ) : (
            <div className="flex items-center gap-3">
                {badge}
                <div className="min-w-0 flex-1">
                    <p className="truncate text-small font-medium text-ink-2"><Tx>{label}</Tx></p>
                    {captionLine}
                </div>
                {number}
            </div>
        );

    const box = cn("block h-full", size === "main" ? "p-5" : "px-4 py-3", CARD_CLASS);
    return href ? (
        <Link href={href} className={cn(box, "focus-visible:outline-2 focus-visible:outline-primary-500")}>
            {body}
        </Link>
    ) : (
        <div className={box}>{body}</div>
    );
}

// ---------- Top-5 lists ----------

// Start accent of a row (logical border → right side in RTL)
const ACCENT: Record<KpiTone, string> = {
    primary: "border-s-primary-500",
    success: "border-s-success",
    warning: "border-s-warning",
    danger: "border-s-danger",
    purple: "border-s-purple",
    indigo: "border-s-indigo",
    teal: "border-s-teal",
};

export function TopList({ rows, empty, accent = "primary" }: { rows: TopRow[]; empty: React.ReactNode; accent?: KpiTone }) {
    if (rows.length === 0) return typeof empty === "string" ? <WidgetEmpty>{empty}</WidgetEmpty> : empty;
    return (
        <ul className="space-y-2">
            {rows.map((r) => (
                <li key={r.key}>
                    <Link
                        href={r.href}
                        className={cn("flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-control border-s-4 bg-bg/60 px-3 py-2.5 transition-colors hover:bg-primary-50", ACCENT[r.accent ?? accent])}
                    >
                        {/* Phones: the title has its own line, badge and date go below it */}
                        <div className="min-w-0 flex-1 basis-full sm:basis-0">
                            <p dir="auto" className="truncate text-small font-medium text-ink">{r.primary}</p>
                            {r.secondary && <p className="truncate text-caption text-ink-3"><Tx>{r.secondary}</Tx></p>}
                        </div>
                        {r.badge && <Badge tone={r.badge.tone}>{r.badge.label}</Badge>}
                        {r.right && <span className={cn("text-caption whitespace-nowrap tabular-nums", r.rightTone === "danger" ? "font-semibold text-danger" : "text-ink-2")}><Tx>{r.right}</Tx></span>}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
