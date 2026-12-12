/**
 * File: features/history/components/history-panel.tsx
 * Purpose: The History tab of a unit or building page (CORE, Step 31): loads the history from the API (core +
 *          module events, each source with its own permission and scope) and shows the summary cards, the filter bar,
 *          Export / Print, the "newest 1,000" note and the month-by-month timeline. Async server component: the page
 *          wraps it in <Suspense> with HistorySkeleton (history-skeleton.tsx).
 */
import { History } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import { getTimeZone } from "@/features/auth/data";
import { formatDate } from "@/lib/format";
import { getHistory } from "../data";
import { historyApiQuery } from "../params";
import type { HistoryFilters, HistoryPlaceKind } from "../types";
import HistoryActions from "./history-actions";
import HistoryFiltersBar from "./history-filters";
import HistorySummary from "./history-summary";
import HistoryTimeline from "./history-timeline";

type HistoryPanelProps = {
    kind: HistoryPlaceKind;
    id: string;
    filters: HistoryFilters; // from the URL (readHistoryFilters)
    canExport: boolean; // reports.export (the API checks it again)
};

export default async function HistoryPanel({ kind, id, filters, canExport }: HistoryPanelProps) {
    const [history, tz] = await Promise.all([getHistory(kind, id, filters), getTimeZone()]);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date()); // company today, YYYY-MM-DD

    if (!history) {
        return <EmptyState icon={History} title="History not available" description="Check the period (at most 5 years) and try again." />;
    }

    // The period the API used (its default when the URL had none) → filters, export and print header agree
    const used = { ...filters, from: history.filters.from, to: history.filters.to };
    const exportHref = canExport ? `/api/history/${kind}/${encodeURIComponent(id)}/export${historyApiQuery(used)}` : undefined;

    return (
        <div>
            {/* ---------- Print header (the filter bar isn't printed) ---------- */}
            <div className="mb-4 hidden print:block">
                <p className="text-h3 font-semibold text-ink">History — {history.place.name}</p>
                <p className="text-small text-ink-3">
                    {formatDate(history.filters.from, tz)} to {formatDate(history.filters.to, tz)}
                </p>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
                <p className="text-small text-ink-3">Everything that happened here: jobs, PPM, requests, assets, parts, move-in / move-out and record changes.</p>
                <HistoryActions exportHref={exportHref} />
            </div>

            <HistorySummary summary={history.summary} tz={tz} filtered={!!(filters.type || filters.status)} />

            <HistoryFiltersBar from={history.filters.from} to={history.filters.to} type={filters.type ?? ""} status={filters.status ?? ""} today={today} />

            {/* ---------- More than 1,000 events ---------- */}
            {history.truncated && (
                <p role="status" className="mb-4 rounded-control border border-warning-line bg-warning-soft px-4 py-2 text-small text-warning-ink">
                    Showing the newest {thousands(history.limit)} events — choose a shorter period to see the older ones.
                </p>
            )}

            {history.events.length ? (
                <HistoryTimeline events={history.events} tz={tz} />
            ) : (
                <EmptyState icon={History} title="Nothing in this period" description="Try a longer period, or another type or status." />
            )}
        </div>
    );
}

// 1000 → "1,000" (by hand: no locale formatting in components)
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
