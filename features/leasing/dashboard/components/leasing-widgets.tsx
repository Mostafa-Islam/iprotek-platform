/**
 * File: features/leasing/dashboard/components/leasing-widgets.tsx
 * Purpose: Leasing & Contracts widgets of the home dashboard (Step 38c; async server components, each in its own <Suspense>
 *          on the page). They read the cached GET /leasing-dashboard and render nothing when their section is missing.
 *          Every number links to the list filtered the same way by the API:
 *          - "Offers to approve" (= /leasing/offers?view=to-approve, oldest first; warning colour)
 *          - "Leases expiring"   (≤ 30 / 60 / 90 days and ended = /contracts?expiring=…, the 5 that need attention first)
 *          - "Units for leasing" (Leased / Under offer / Vacant / Off market = /leasing/units?state=…)
 *          Uses the core widget parts (module → core imports are allowed).
 */
import { BadgeCheck, CalendarClock, CircleSlash, DoorOpen, FileSignature, Hourglass, KeyRound, LayoutGrid } from "lucide-react";
import { KpiTile, TopList, WidgetCard, WidgetEmpty } from "@/features/dashboard/components/widget-card";
import type { TopRow } from "@/features/dashboard/types";
import { formatMoney } from "@/lib/format";
import { expiryBadge, UNIT_STATE_LABEL } from "../../tones";
import { getLeasingDashboard } from "../data";

const viewAll = (href: string, total: number) => ({ href, label: `View all (${total})` });

export async function OffersToApproveWidget() {
    const section = (await getLeasingDashboard())?.offersToApprove;
    if (!section) return null;
    const rows = section.top.map(
        (o): TopRow => ({
            key: o.id,
            href: `/leasing/offers/${o.id}`,
            primary: `${o.code} · ${o.unitNumber}, ${o.buildingName}`,
            secondary: `${o.prospectName} · ${formatMoney(o.monthlyRent)} / month${o.freeMonths ? ` · ${o.freeMonths} free month(s)` : ""}`,
            right: o.askingRent !== null && o.monthlyRent < o.askingRent ? "Below asking" : undefined,
            rightTone: o.askingRent !== null && o.monthlyRent < o.askingRent ? "danger" : undefined,
        }),
    );
    return (
        <WidgetCard title="Offers to approve" icon={Hourglass} iconTone="warning" viewAll={viewAll("/leasing/offers?view=to-approve", section.count)}>
            <TopList accent="warning" rows={rows} empty={<WidgetEmpty icon={BadgeCheck} tone="success">No offer is waiting for approval.</WidgetEmpty>} />
        </WidgetCard>
    );
}

export async function LeasesExpiringWidget() {
    const section = (await getLeasingDashboard())?.expiring;
    if (!section) return null;
    const { counts } = section;
    const rows = section.top.map((c): TopRow => {
        const badge = expiryBadge(c.expiry);
        return {
            key: c.id,
            href: `/contracts/${c.id}`,
            primary: `${c.code} · ${c.place}, ${c.buildingName}`,
            secondary: c.partyName,
            badge: badge ? { label: badge.text, tone: badge.tone } : undefined,
            accent: c.expiry.state === "ended" ? "danger" : c.expiry.band === 30 ? "danger" : "warning",
        };
    });
    return (
        <WidgetCard title="Leases expiring" icon={CalendarClock} iconTone="warning" viewAll={viewAll("/contracts?expiring=90", counts.d90)}>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <KpiTile size="slim" label="≤ 30 days" value={counts.d30} href="/contracts?expiring=30" tone="danger" calm={counts.d30 ? undefined : "None"} />
                <KpiTile size="slim" label="≤ 60 days" value={counts.d60} href="/contracts?expiring=60" tone="warning" calm={counts.d60 ? undefined : "None"} />
                <KpiTile size="slim" label="≤ 90 days" value={counts.d90} href="/contracts?expiring=90" tone="warning" calm={counts.d90 ? undefined : "None"} />
                <KpiTile size="slim" label="Ended — not renewed" value={counts.ended} href="/contracts?expiring=ended" tone="danger" calm={counts.ended ? undefined : "All closed"} />
            </div>
            <TopList accent="warning" rows={rows} empty={<WidgetEmpty icon={BadgeCheck} tone="success">No lease ends in the next 90 days.</WidgetEmpty>} />
        </WidgetCard>
    );
}

export async function LeasingUnitsWidget() {
    const units = (await getLeasingDashboard())?.units;
    if (!units) return null;
    const tile = (state: keyof typeof units, icon: typeof KeyRound, tone: "success" | "warning" | "danger" | "primary") => (
        <KpiTile size="slim" label={UNIT_STATE_LABEL[state]} value={units[state]} href={`/leasing/units?state=${state}`} icon={icon} tone={tone} />
    );
    return (
        <WidgetCard title="Units for leasing" icon={LayoutGrid} iconTone="indigo" viewAll={{ href: "/leasing/units", label: "Open units" }}>
            <div className="grid grid-cols-2 gap-3">
                {tile("LEASED", KeyRound, "success")}
                {tile("UNDER_OFFER", FileSignature, "warning")}
                {tile("VACANT", DoorOpen, units.VACANT ? "danger" : "success")}
                {tile("OFF_MARKET", CircleSlash, "primary")}
            </div>
        </WidgetCard>
    );
}
