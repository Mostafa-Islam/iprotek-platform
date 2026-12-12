/**
 * File: features/maintenance/defects/components/defect-stats.tsx
 * Purpose: 4 stat cards above the defect list: To assess (Reported), With the contractor (sent / inspected / reopened),
 *          Overdue (with the contractor past the fix-by date — the API's flag) and To verify (rectified, waiting for us).
 *          Counts only what the user may see (the API already scoped the rows). Colours mean something: overdue = danger.
 */
import { AlarmClock, ClipboardCheck, HardHat, Inbox } from "lucide-react";
import StatCard from "@/components/ui/stat-card";
import { CONTRACTOR_STATUSES } from "../status";
import type { Defect } from "../types";

export default function DefectStats({ data }: { data: Defect[] }) {
    const count = (test: (d: Defect) => boolean) => data.filter(test).length;
    const overdue = count((d) => d.overdue);

    return (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Inbox} label="To assess" value={count((d) => d.status === "REPORTED")} caption="Reported, not decided yet" tone="primary" />
            <StatCard icon={HardHat} label="With the contractor" value={count((d) => CONTRACTOR_STATUSES.includes(d.status))} caption="Sent, inspected or reopened" tone="indigo" />
            <StatCard icon={AlarmClock} label="Overdue" value={overdue} caption={overdue ? "Past the fix-by date" : "All on time"} tone={overdue ? "danger" : "success"} />
            <StatCard icon={ClipboardCheck} label="To verify" value={count((d) => d.status === "RECTIFIED")} caption="Rectified — check the work" tone="warning" />
        </div>
    );
}
