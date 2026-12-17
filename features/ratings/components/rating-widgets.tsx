/**
 * File: features/ratings/components/rating-widgets.tsx
 * Purpose: Rating widgets of the home dashboard (CORE, Step 43), from the cached GET /dashboard/core; a missing section draws nothing:
 *          - "Low ratings" (ratings.view) = /ratings?view=low-open, oldest first
 *          - "How did we do?" (ratings.create, residents): finished jobs still to rate, with the Rate button; nothing to rate → no widget
 */
import { Star, StarOff } from "lucide-react";
import { TopList, WidgetCard, WidgetEmpty } from "@/features/dashboard/components/widget-card";
import { getCoreDashboard } from "@/features/dashboard/data";
import JobsToRate from "./jobs-to-rate";

export async function LowRatingsWidget() {
    const { lowRatings } = await getCoreDashboard();
    if (!lowRatings) return null;
    return (
        <WidgetCard title="Low ratings" icon={StarOff} iconTone="danger" viewAll={{ href: "/ratings?view=low-open", label: `View all (${lowRatings.total})` }}>
            <TopList
                accent="danger"
                empty={<WidgetEmpty tone="success">No low rating is waiting.</WidgetEmpty>}
                rows={lowRatings.rows.map((r) => ({
                    key: r.id,
                    href: "/ratings?view=low-open",
                    primary: `${r.sourceCode} · ${r.sourceTitle}`,
                    secondary: [r.residentName, r.unitNumber, r.comment].filter(Boolean).join(" · "),
                    badge: { label: `${r.stars} of 5`, tone: "danger" as const },
                }))}
            />
        </WidgetCard>
    );
}

export async function RateJobsWidget() {
    const { toRate } = await getCoreDashboard();
    if (!toRate?.total) return null;
    return (
        <WidgetCard title="How did we do?" icon={Star} iconTone="warning">
            <JobsToRate jobs={toRate.rows} plain />
        </WidgetCard>
    );
}
