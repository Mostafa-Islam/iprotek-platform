/**
 * File: features/maintenance/work-requests/components/work-request-stats.tsx
 * Purpose: 4 stat cards above the request list: Waiting for review (Submitted), Approved (waiting for a
 *          work order), Converted this month, Rejected / cancelled this month (company time zone).
 *          Counts only what the user may see (the API already scoped the rows).
 */
import { CircleCheck, ClipboardCheck, Inbox, XCircle } from "lucide-react";
import StatCard from "@/components/ui/stat-card";
import { monthKey, monthOf } from "@/lib/format";
import type { WorkRequest } from "../types";

export default function WorkRequestStats({ data, tz }: { data: WorkRequest[]; tz: string }) {
    const thisMonth = monthKey(tz);
    // "Decided this month" = last change (review / withdraw) in this month
    const inMonth = (r: WorkRequest) => monthOf(r.reviewedAt ?? r.updatedAt, tz) === thisMonth;
    const count = (test: (r: WorkRequest) => boolean) => data.filter(test).length;

    return (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Inbox} label="Waiting for review" value={count((r) => r.status === "SUBMITTED")} caption="Submitted" tone="primary" />
            <StatCard icon={ClipboardCheck} label="Approved" value={count((r) => r.status === "APPROVED")} caption="Waiting for a work order" tone="teal" />
            <StatCard icon={CircleCheck} label="Converted this month" value={count((r) => r.status === "CONVERTED" && inMonth(r))} caption="Turned into work orders" tone="success" />
            <StatCard
                icon={XCircle}
                label="Rejected / cancelled"
                value={count((r) => (r.status === "REJECTED" || r.status === "CANCELLED") && inMonth(r))}
                caption="This month"
                tone="danger"
            />
        </div>
    );
}
