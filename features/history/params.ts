/**
 * File: features/history/params.ts
 * Purpose: Pure helpers of the History tab (client-safe, tested in history-params.test.mts with `npm test`):
 *          - the tab's URL params (?tab=history&hfrom=&hto=&htype=&hstatus= — "h" so they never clash with other
 *            filters of the unit / building page), read and checked: a bad value is ignored (never a 400), a period
 *            longer than 5 years or ending before it starts falls back to the API's default (last 12 months)
 *          - the API query of the same filters (page and Excel export use the same one)
 *          - the timeline's months: events grouped by month in the company time zone, newest month first
 *          No path aliases and ".ts" imports: Node runs the test file directly.
 */
import { HISTORY_TYPES, type HistoryEvent, type HistoryEventType, type HistoryFilters } from "./types.ts";

// URL names of the filters
export const HISTORY_PARAM = { from: "hfrom", to: "hto", type: "htype", status: "hstatus" } as const;

// Longest period (same rule as the API)
export const MAX_HISTORY_YEARS = 5;

type Raw = string | string[] | undefined;
const text = (raw: Raw) => (typeof raw === "string" ? raw : undefined);
const isDay = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

// "YYYY-MM-DD" − n years + 1 day (the first day of an n-year period ending on `to`)
export function periodStart(to: string, years: number): string {
    const d = new Date(`${to}T00:00:00.000Z`);
    d.setUTCFullYear(d.getUTCFullYear() - years);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
}

// URL params → filters; anything invalid is left out (the API then uses its default)
export function readHistoryFilters(params: Record<string, Raw>): HistoryFilters {
    let from = text(params[HISTORY_PARAM.from]);
    let to = text(params[HISTORY_PARAM.to]);
    if (!isDay(from)) from = undefined;
    if (!isDay(to)) to = undefined;
    // A broken period (end before start, more than 5 years) → back to the default
    if (from && to && (from > to || from < periodStart(to, MAX_HISTORY_YEARS))) from = to = undefined;

    const type = text(params[HISTORY_PARAM.type]);
    const status = text(params[HISTORY_PARAM.status]);
    return {
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
        ...(type && (HISTORY_TYPES as readonly string[]).includes(type) ? { type: type as HistoryEventType } : {}),
        ...(status && /^[A-Z_]{2,30}$/.test(status) ? { status } : {}),
    };
}

// Filters → the API query ("?from=…&types=…"), "" when empty
export function historyApiQuery(f: HistoryFilters): string {
    const params = new URLSearchParams();
    if (f.from) params.set("from", f.from);
    if (f.to) params.set("to", f.to);
    if (f.type) params.set("types", f.type);
    if (f.status) params.set("status", f.status);
    return params.size ? `?${params}` : "";
}

// ---------- Months of the timeline ----------

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export type HistoryMonth = { key: string; label: string; events: HistoryEvent[] };

// Events (already newest first) → months in the company time zone, in the same order
export function groupByMonth(events: HistoryEvent[], tz: string): HistoryMonth[] {
    const format = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit" });
    const months: HistoryMonth[] = [];
    for (const e of events) {
        const parts = format.formatToParts(new Date(e.at));
        const y = parts.find((p) => p.type === "year")?.value ?? "0000";
        const m = parts.find((p) => p.type === "month")?.value ?? "01";
        const key = `${y}-${m}`;
        const last = months.at(-1);
        if (last?.key === key) last.events.push(e);
        else months.push({ key, label: `${MONTH_NAMES[Number(m) - 1]} ${y}`, events: [e] });
    }
    return months;
}
