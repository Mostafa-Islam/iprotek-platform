/**
 * File: features/history/components/history-summary.tsx
 * Purpose: The cards above the history timeline. Each card says what it covers ("in the period", "open now",
 *          "any date"), and a note says they don't follow the Type / Status filters — the API computes them for the
 *          whole period. A card the user may not see (null: permission, scope "own" for the cost, module off) is
 *          left out.
 */
import { Banknote, CalendarCheck, Clock, Users, Wrench } from "lucide-react";
import StatCard from "@/components/ui/stat-card";
import { formatDate, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { HistorySummary as Summary } from "../types";

type HistorySummaryProps = { summary: Summary; tz: string; filtered: boolean };

export default function HistorySummary({ summary: s, tz, filtered }: HistorySummaryProps) {
    const cards = [
        s.workOrders !== null && <StatCard key="wo" icon={Wrench} label="Work orders" value={s.workOrders} caption="Created in the period" tone="primary" />,
        s.openWorkOrders !== null && (
            <StatCard key="open" icon={Clock} label="Open work orders" value={s.openWorkOrders} caption="Open now — any date" tone={s.openWorkOrders > 0 ? "warning" : "success"} />
        ),
        s.workOrders !== null && (
            <StatCard key="last" icon={CalendarCheck} label="Last service" value={s.lastService ? formatDate(s.lastService, tz) : "—"} caption="Last completed work order — any date" tone="teal" />
        ),
        s.maintenanceCost !== null && <StatCard key="cost" icon={Banknote} label="Maintenance cost" value={formatMoney(s.maintenanceCost)} caption="Labor + parts — in the period" tone="purple" />,
        s.movedIn !== null && (
            <StatCard key="res" icon={Users} label="Residents" value={`${s.movedIn} in · ${s.movedOut ?? 0} out`} caption="Moved in / out — in the period" tone="indigo" />
        ),
    ].filter(Boolean);

    if (cards.length === 0) return null;
    return (
        <div className="mb-4">
            <div className={cn("grid gap-4 sm:grid-cols-2", cards.length >= 5 ? "xl:grid-cols-5" : cards.length === 4 ? "xl:grid-cols-4" : "xl:grid-cols-3")}>{cards}</div>
            {/* The cards are for the whole period: say so when a Type / Status filter narrows the list below */}
            {filtered && <p className="mt-2 text-caption text-ink-3">The cards cover the whole period — they don&apos;t follow the Type and Status filters.</p>}
        </div>
    );
}
