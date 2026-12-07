/**
 * File: features/maintenance/ppm/components/ppm-stats.tsx
 * Purpose: 4 stat cards above the PPM list: Active, Paused, Due this week, Overdue.
 *          "Due this week" / "Overdue" are computed by the API in the company time zone
 *          (overdue = a work order of the plan still open after its due date).
 */
import { AlertTriangle, CalendarClock, CalendarRange, PauseCircle } from "lucide-react";
import StatCard from "@/components/ui/stat-card";
import type { PpmPlan } from "../types";

export default function PpmStats({ data }: { data: PpmPlan[] }) {
    const count = (test: (p: PpmPlan) => boolean) => data.filter(test).length;

    const active = count((p) => p.status === "ACTIVE" && !p.ended);
    const ended = count((p) => p.ended);
    const paused = count((p) => p.status === "PAUSED" && !p.ended);
    const dueThisWeek = count((p) => p.dueThisWeek);
    const overdue = count((p) => p.overdue);

    return (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={CalendarClock} label="Active" value={active} caption={ended ? `${ended} ended` : "Creating work orders"} tone="success" />
            <StatCard icon={PauseCircle} label="Paused" value={paused} caption="No new work orders" tone="warning" />
            <StatCard icon={CalendarRange} label="Due this week" value={dueThisWeek} caption="Next 7 days" tone="primary" />
            <StatCard icon={AlertTriangle} label="Overdue" value={overdue} caption="Open work order past due" tone="danger" />
        </div>
    );
}
