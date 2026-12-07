/**
 * File: features/maintenance/work-orders/components/work-order-stats.tsx
 * Purpose: 4 stat cards above the work-order list: Open, In Progress (+ on hold), Overdue,
 *          Completed this month (in the company time zone). Counts only what the user may see
 *          (the API already scoped the rows).
 */
import { AlertTriangle, CircleCheck, ClipboardList, Hammer } from "lucide-react";
import StatCard from "@/components/ui/stat-card";
import { monthKey, monthOf } from "@/lib/format";
import type { WorkOrder } from "../types";

// tz = company time zone (server: getTimeZone())
export default function WorkOrderStats({ data, tz }: { data: WorkOrder[]; tz: string }) {
    const count = (test: (w: WorkOrder) => boolean) => data.filter(test).length;

    const open = count((w) => w.status === "OPEN");
    const inProgress = count((w) => w.status === "IN_PROGRESS");
    const onHold = count((w) => w.status === "ON_HOLD");
    const overdue = count((w) => w.overdue);
    const thisMonth = monthKey(tz);
    const completed = count((w) => !!w.completedAt && monthOf(w.completedAt, tz) === thisMonth);

    return (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={ClipboardList} label="Open" value={open} caption="Not started yet" tone="primary" />
            <StatCard icon={Hammer} label="In Progress" value={inProgress} caption={`${onHold} on hold`} tone="warning" />
            <StatCard icon={AlertTriangle} label="Overdue" value={overdue} caption="Past the due date" tone="danger" />
            <StatCard icon={CircleCheck} label="Completed this month" value={completed} caption="Completed or closed" tone="success" />
        </div>
    );
}
