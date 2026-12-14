/**
 * File: features/leasing/dashboard/components/rent-widgets.tsx
 * Purpose: Rent widgets of the home dashboard (Step 39, rent.view; async server components, each in its own <Suspense> on the
 *          page). They read the cached GET /leasing-dashboard and render nothing when their section is missing. Every number
 *          links to the list filtered the same way by the API:
 *          - "Overdue rent"        (= /rent?view=overdue[&aging=…]: total, 4 age groups, the 5 oldest)
 *          - "Cheques to deposit"  (= /cheques?view=to-deposit: cheque date within 7 days or passed)
 *          - "Bounced cheques"     (= /cheques?view=bounced: the rent is still to pay)
 *          - "Deposits to refund"  (= /deposits?view=to-refund)
 */
import { BadgeCheck, Banknote, HandCoins, Landmark, TriangleAlert } from "lucide-react";
import { KpiTile, TopList, WidgetCard, WidgetEmpty } from "@/features/dashboard/components/widget-card";
import type { TopRow } from "@/features/dashboard/types";
import { formatDate, formatMoney } from "@/lib/format";
import { AGING_LABEL } from "../../rent/tones";
import { getLeasingDashboard } from "../data";
import type { DashboardCheque } from "../types";

const viewAll = (href: string, total: number) => ({ href, label: `View all (${total})` });

export async function OverdueRentWidget() {
    const section = (await getLeasingDashboard())?.overdueRent;
    if (!section) return null;
    const rows = section.top.map(
        (i): TopRow => ({
            key: i.id,
            href: `/contracts/${i.contractId}?tab=schedule`,
            primary: `${i.tenantName} · ${formatMoney(i.balance)}`,
            secondary: `${i.contractCode} · ${i.unitNumber}, ${i.buildingName} · due ${formatDate(i.dueDate)}`,
            right: `${i.daysLate} days late`,
            rightTone: "danger",
        }),
    );
    return (
        <WidgetCard title="Overdue rent" icon={Banknote} iconTone={section.count ? "danger" : "success"} viewAll={viewAll("/rent?view=overdue", section.count)}>
            <p className="mb-3 text-h3 font-semibold text-ink">{formatMoney(section.total)}</p>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {section.buckets.map((b) => (
                    <KpiTile key={b.bucket} size="slim" label={AGING_LABEL[b.bucket]} value={b.count} caption={b.count ? formatMoney(b.total) : undefined} href={`/rent?view=overdue&aging=${b.bucket}`} tone={b.bucket === "0-30" ? "warning" : "danger"} calm={b.count ? undefined : "None"} />
                ))}
            </div>
            <TopList accent="danger" rows={rows} empty={<WidgetEmpty icon={BadgeCheck} tone="success">No rent is late.</WidgetEmpty>} />
        </WidgetCard>
    );
}

const chequeRow = (c: DashboardCheque, right: string): TopRow => ({
    key: c.id,
    href: `/contracts/${c.contractId}?tab=cheques`,
    primary: `${c.chequeNumber} · ${formatMoney(c.amount)}`,
    secondary: `${c.tenantName} · ${c.unitNumber}, ${c.buildingName} · ${c.bankName}`,
    right,
});

export async function ChequesToDepositWidget() {
    const section = (await getLeasingDashboard())?.chequesToDeposit;
    if (!section) return null;
    return (
        <WidgetCard title="Cheques to deposit" icon={Landmark} iconTone="indigo" viewAll={viewAll("/cheques?view=to-deposit", section.count)}>
            {section.count > 0 && <p className="mb-3 text-small text-ink-2">{formatMoney(section.total)} within the next 7 days</p>}
            <TopList accent="indigo" rows={section.top.map((c) => chequeRow(c, formatDate(c.chequeDate)))} empty={<WidgetEmpty icon={BadgeCheck} tone="success">No cheque to bring to the bank this week.</WidgetEmpty>} />
        </WidgetCard>
    );
}

export async function BouncedChequesWidget() {
    const section = (await getLeasingDashboard())?.bouncedCheques;
    if (!section) return null;
    return (
        <WidgetCard title="Bounced cheques" icon={TriangleAlert} iconTone={section.count ? "danger" : "success"} viewAll={viewAll("/cheques?view=bounced", section.count)}>
            {section.count > 0 && <p className="mb-3 text-small text-ink-2">{formatMoney(section.total)} still to pay or replace</p>}
            <TopList accent="danger" rows={section.top.map((c) => chequeRow(c, c.bouncedOn ? formatDate(c.bouncedOn) : ""))} empty={<WidgetEmpty icon={BadgeCheck} tone="success">No bounced cheque is open.</WidgetEmpty>} />
        </WidgetCard>
    );
}

export async function DepositsToRefundWidget() {
    const section = (await getLeasingDashboard())?.depositsToRefund;
    if (!section) return null;
    const rows = section.top.map((d): TopRow => ({ key: d.id, href: d.href, primary: `${d.partyName} · ${formatMoney(d.heldAmount)}`, secondary: `${d.code} · ${d.unitNumber}` }));
    return (
        <WidgetCard title="Deposits to refund" icon={HandCoins} iconTone="warning" viewAll={viewAll("/deposits?view=to-refund", section.count)}>
            {section.count > 0 && <p className="mb-3 text-small text-ink-2">{formatMoney(section.total)} held for ended leases and withdrawn offers</p>}
            <TopList accent="warning" rows={rows} empty={<WidgetEmpty icon={BadgeCheck} tone="success">No deposit is waiting.</WidgetEmpty>} />
        </WidgetCard>
    );
}
