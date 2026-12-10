"use client";
/**
 * File: features/maintenance/dashboard/components/trend-chart.tsx
 * Purpose: Work orders created vs completed (the only recharts component of the app): rounded bars, Created = primary,
 *          Completed = success, light grid, tooltip, the day axis reversed in RTL. The numbers come from the API (one
 *          bar per day); "Weekly" only adds the same days up into 5 bars, latest week last: 4 full weeks of 7 days and
 *          a short first bar for the days left (e.g. 2), each labelled with its real date range ("13–19 Nov").
 */
import { useState, useSyncExternalStore } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDayRange } from "@/lib/format";
import { cn } from "@/lib/utils";

type TrendDay = { date: string; label: string; created: number; completed: number };
type Mode = "daily" | "weekly";

// The page direction (no listener needed: it doesn't change while the page is open)
const subscribe = () => () => {};
const isRtl = () => document.documentElement.dir === "rtl";

// Days (oldest first) → weeks counted back from the latest day; the oldest bucket holds what is left
export function toWeeks(days: TrendDay[]): TrendDay[] {
    const weeks: TrendDay[] = [];
    for (let end = days.length; end > 0; end -= 7) {
        const chunk = days.slice(Math.max(0, end - 7), end);
        weeks.unshift({
            date: chunk[0].date,
            label: formatDayRange(chunk[0].date, chunk[chunk.length - 1].date),
            created: chunk.reduce((n, d) => n + d.created, 0),
            completed: chunk.reduce((n, d) => n + d.completed, 0),
        });
    }
    return weeks;
}

export default function TrendChart({ days }: { days: TrendDay[] }) {
    const rtl = useSyncExternalStore(subscribe, isRtl, () => false);
    const [mode, setMode] = useState<Mode>("daily");
    const data = mode === "weekly" ? toWeeks(days) : days;
    const tick = { fontSize: 11, fill: "var(--color-ink-3)" };

    return (
        <div>
            {/* ---------- Daily / Weekly toggle ---------- */}
            <div role="group" aria-label="Group bars by" className="mb-3 inline-flex rounded-control border border-border bg-bg p-0.5 text-caption font-medium">
                {(["daily", "weekly"] as const).map((m) => (
                    <button
                        key={m}
                        type="button"
                        aria-pressed={mode === m}
                        onClick={() => setMode(m)}
                        className={cn("rounded-lg px-3 py-1 transition", mode === m ? "bg-surface text-ink shadow-card" : "text-ink-3 hover:text-ink")}
                    >
                        {m === "daily" ? "Daily" : "Weekly"}
                    </button>
                ))}
            </div>

            {/* ---------- Chart ---------- */}
            <div className="h-56 w-full" role="img" aria-label={`Bar chart of work orders created and completed per ${mode === "daily" ? "day" : "week"}`}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 4 }} barGap={2} barCategoryGap={mode === "weekly" ? "28%" : "18%"}>
                        <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" strokeOpacity={0.7} />
                        <XAxis dataKey="label" reversed={rtl} tick={tick} tickLine={false} axisLine={false} interval={mode === "weekly" ? 0 : "preserveStartEnd"} minTickGap={16} />
                        <YAxis orientation={rtl ? "right" : "left"} allowDecimals={false} tick={tick} tickLine={false} axisLine={false} width={28} />
                        <Tooltip
                            cursor={{ fill: "var(--color-primary-50)", radius: 6 }}
                            contentStyle={{ borderRadius: 10, borderColor: "var(--color-border)", boxShadow: "var(--shadow-pop)", fontSize: 12 }}
                        />
                        <Bar dataKey="created" name="Created" fill="var(--color-primary-500)" radius={[6, 6, 2, 2]} maxBarSize={mode === "weekly" ? 36 : 14} />
                        <Bar dataKey="completed" name="Completed" fill="var(--color-success)" radius={[6, 6, 2, 2]} maxBarSize={mode === "weekly" ? 36 : 14} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
