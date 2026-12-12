/**
 * File: features/maintenance/appointments/components/appointment-view-tabs.tsx
 * Purpose: Quick views of the Appointments page as links (?view=…) with the API's counts: To book · Today ·
 *          Next 7 days · No access (30 days) · All. Server component (plain links, no client JS).
 */
import Link from "next/link";
import { cn } from "@/lib/utils";
import { APPOINTMENT_VIEW_LABEL } from "../tones";
import type { AppointmentCounts, AppointmentView } from "../types";

const TABS: { view?: AppointmentView; count?: keyof AppointmentCounts; label: string }[] = [
    { view: "to-book", count: "toBook", label: APPOINTMENT_VIEW_LABEL["to-book"] },
    { view: "today", count: "today", label: APPOINTMENT_VIEW_LABEL.today },
    { view: "week", count: "week", label: APPOINTMENT_VIEW_LABEL.week },
    { view: "no-access", count: "noAccess", label: APPOINTMENT_VIEW_LABEL["no-access"] },
    { label: "All" },
];

export default function AppointmentViewTabs({ active, counts }: { active?: AppointmentView; counts: AppointmentCounts }) {
    return (
        <nav aria-label="Quick views" className="mb-4 flex flex-wrap gap-2">
            {TABS.map((t) => {
                const on = t.view === active;
                return (
                    <Link
                        key={t.label}
                        href={t.view ? `/appointments?view=${t.view}` : "/appointments"}
                        aria-current={on ? "page" : undefined}
                        className={cn(
                            "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-small font-medium",
                            on ? "border-primary-600 bg-primary-600 text-white" : "border-border bg-surface text-ink-2 hover:bg-bg"
                        )}
                    >
                        {t.label}
                        {t.count && <span className={cn("rounded-full px-2 text-caption", on ? "bg-white/20" : "bg-bg")}>{counts[t.count]}</span>}
                    </Link>
                );
            })}
        </nav>
    );
}
